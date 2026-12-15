import { it, expect, afterEach, vi } from "vitest";
import { render } from "solid-js/web";
import { createSignal, onCleanup } from "solid-js";
import {
    Routes,
    Page,
    Overlay,
    Layout,
    useParams,
    useQueryParams,
    useIsActive,
    navigate,
} from "../src/index";
import { routes } from "../src/store";
let stop: () => void;
const root = document.body;
const tick = () => new Promise((r) => setTimeout(r, 0));
afterEach(() => {
    stop();
    navigate("/");
});
it("redirect, same page updates, overlay and history", async () => {
    let mounts = 0;
    function PageView() {
        mounts++;
        const p = useParams(),
            q = useQueryParams(),
            active = useIsActive();
        return (
            <p>
                {p.id}-{q.x}-{String(active())}
            </p>
        );
    }
    function Dialog() {
        const p = useParams();
        return <aside>{p.item}</aside>;
    }
    stop = render(
        () => (
            <Routes initialPath="/a/1">
                <Layout component={(p) => <section>{p.children}</section>}>
                    <Page path="a/:id" component={PageView}>
                        <Overlay path="view/:item" component={Dialog} />
                    </Page>
                </Layout>
            </Routes>
        ),
        root,
    );
    expect(root.querySelector("section p")?.textContent).toBe("1--true");
    navigate("/a/2?x=test");
    expect(root.textContent).toBe("2-test-true");
    navigate("/a/2/view/3");
    expect(root.textContent).toBe("2--false3");
    history.replaceState({}, "", "/a/2?x=back");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(root.textContent).toBe("2-back-true");
    expect(mounts).toBe(1);
});
it("late load cannot overwrite newer selection, reuses request", async () => {
    let resolve!: () => void;
    const slow = Object.assign(() => "slow", {
        preload: vi.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    navigate("/fast/1");
    stop = render(
        () => (
            <Routes>
                <Page
                    path="fast/:id"
                    component={() => {
                        const p = useParams();
                        return <p>{p.id}</p>;
                    }}
                />
                <Page path="slow" component={slow} />
            </Routes>
        ),
        root,
    );
    navigate("/slow");
    navigate("/slow?q=2");
    await tick();
    expect(root.textContent).toBe("1");
    navigate("/fast/3");
    resolve();
    await tick();
    expect(root.textContent).toBe("3");
    navigate("/slow");
    expect(root.textContent).toBe("slow");
    expect(slow.preload).toHaveBeenCalledTimes(1);
});
it("failure and retry", async () => {
    const retry = Object.assign(() => "ok", {
        preload: vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(1),
    });
    navigate("/retry");
    stop = render(
        () => (
            <Routes>
                <Page path="retry" component={retry} />
            </Routes>
        ),
        root,
    );
    expect(root.querySelector("[role=status]")).toBeTruthy();
    await tick();
    root.querySelector("button")!.click();
    await tick();
    expect(root.textContent).toBe("ok");
});
it("unregisters removed routes", () => {
    const [show, set] = createSignal(true);
    navigate("/temp");
    const disposed = vi.fn();
    stop = render(
        () => (
            <Routes>
                {show() && (
                    <Page
                        path="temp"
                        component={() => {
                            onCleanup(disposed);
                            return "temp";
                        }}
                    />
                )}
            </Routes>
        ),
        root,
    );
    set(false);
    expect(disposed).toHaveBeenCalledOnce();
    stop();
    expect(routes.length).toBe(0);
});
it("incoming page reads committed parameters on mount", () => {
    navigate("/start");
    stop = render(
        () => (
            <Routes>
                <Page path="start" component={() => "start"} />
                <Page path="end/:id" component={() => useParams().id + "-" + useQueryParams().q} />
            </Routes>
        ),
        root,
    );
    navigate("/end/123?q=value");
    expect(root.textContent).toBe("123-value");
});
it("overlay direct link and query updates", () => {
    navigate("/posts/1/comments/2?sort=old");
    const Parent = () => {
        const p = useParams();
        return <p>{p.post}</p>;
    };
    const Child = () => {
        const q = useQueryParams(),
            p = useParams();
        return (
            <aside>
                {p.comment}-{q.sort}
            </aside>
        );
    };
    stop = render(
        () => (
            <Routes>
                <Page path="posts/:post" component={Parent}>
                    <Overlay path="comments/:comment" component={Child} />
                </Page>
            </Routes>
        ),
        root,
    );
    expect(root.textContent).toBe("12-old");
    navigate("/posts/1/comments/2?sort=new");
    expect(root.textContent).toBe("12-new");
});
it("a disposed router cannot update the next router", async () => {
    let resolve!: () => void;
    const lazy = Object.assign(() => "late", {
        preload: () => new Promise<void>((r) => (resolve = r)),
    });
    navigate("/old/old");
    stop = render(
        () => (
            <Routes>
                <Page path="old/:id" component={lazy} />
            </Routes>
        ),
        root,
    );
    await tick();
    stop();
    expect(routes.length).toBe(0);
    navigate("/new/new");
    stop = render(
        () => (
            <Routes>
                <Page
                    path="new/:id"
                    component={() => {
                        const p = useParams();
                        return <p>{p.id}</p>;
                    }}
                />
            </Routes>
        ),
        root,
    );
    resolve();
    await tick();
    expect(root.textContent).toBe("new");
});
it("obsolete failure does not affect later navigation", async () => {
    let reject!: (reason: Error) => void;
    const late = Object.assign(() => "late", {
        preload: () => new Promise<void>((_, r) => (reject = r)),
    });
    navigate("/later");
    stop = render(
        () => (
            <Routes>
                <Page path="later" component={late} />
                <Page path="now" component={() => "now"} />
            </Routes>
        ),
        root,
    );
    await tick();
    navigate("/now");
    reject(Error());
    await tick();
    expect(root.textContent).toBe("now");
    expect(root.querySelector("[role=alert]")).toBeNull();
});
it("unknown paths preserve the previous page until unregistration", () => {
    let mounts = 0;
    navigate("/known");
    stop = render(
        () => (
            <Routes>
                <Page
                    path="known"
                    component={() => {
                        mounts++;
                        return "known";
                    }}
                />
            </Routes>
        ),
        root,
    );
    navigate("/unknown");
    navigate("/known");
    expect(mounts).toBe(1);
});
it("passes preload errors and retry to a custom fallback", async () => {
    const reason = new Error("offline");
    const lazy = Object.assign(() => "done", {
        preload: vi.fn().mockRejectedValueOnce(reason).mockResolvedValue(1),
    });
    navigate("/offline");
    stop = render(
        () => (
            <Routes
                errorFallback={({ error, retry }) => (
                    <button onClick={retry}>{String(error)}</button>
                )}
            >
                <Page path="offline" component={lazy} />
            </Routes>
        ),
        root,
    );
    await tick();
    expect(root.querySelector("[role=alert]")?.textContent).toBe("Error: offline");
    root.querySelector("button")!.click();
    await tick();
    expect(root.textContent).toBe("done");
});
