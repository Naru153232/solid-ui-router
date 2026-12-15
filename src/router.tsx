import {
    createContext,
    useContext,
    createMemo,
    createEffect,
    createSignal,
    type Component,
    type JSXElement,
    Show,
    onMount,
    untrack,
} from "solid-js";
import { Dynamic } from "solid-js/web";
import { createStore, reconcile } from "solid-js/store";

import { routes, type RouteMatch } from "./store";
import { usePathname, navigate, replaceNavigate } from "./history";
import { isRegistered, matchRoutes } from "./match";
import { normalizePath } from "./utils";
import { createRoutePreloader, createRouteTransition } from "./routeTransition";
import {
    IsActiveContext,
    RenderBranch,
    RouteError,
    RouteErrorContext,
    type RouteErrorProps,
    RouteLoading,
} from "./routeView";

export { Layout, Overlay, Page } from "./routeRegistration";
export { useIsActive } from "./routeView";

const [paramsStore, setParamsStore] = createStore<Record<string, string>>({});
const ParamsContext = createContext<Record<string, string>>(paramsStore);
export const useParams = (): Record<string, string> => useContext(ParamsContext);

const [queryStore, setQueryStore] = createStore<Record<string, string>>({});
const QueryContext = createContext<Record<string, string>>(queryStore);
export const useQueryParams = (): Record<string, string> => useContext(QueryContext);

export function Navigate(props: { href: string }): JSXElement {
    onMount(() => {
        navigate(props.href);
    });

    return null;
}

export function Routes(props: {
    children: JSXElement;
    initialPath?: string;
    errorFallback?: Component<RouteErrorProps>;
}): JSXElement {
    const [hasRegistered, setHasRegistered] = createSignal(false);
    const location = createMemo(() => usePathname().split("?"));
    const path = createMemo(() => location()[0]);

    onMount(() => setHasRegistered(true));

    // Initial Redirect
    createEffect(() => {
        if (!hasRegistered() || !props.initialPath) {
            return;
        }

        const currentPath = path();
        const targetPath = normalizePath(props.initialPath);

        if ((currentPath === "/" || currentPath === "") && targetPath !== "/") {
            replaceNavigate(targetPath);
        }
    });

    // Only a committed page can serve as the background of an overlay.
    const [activePage, setActivePage] = createSignal<RouteMatch | null>(null);
    const matches = createMemo(() => {
        if (!hasRegistered()) return { page: null, overlay: null };
        return matchRoutes(routes, path(), untrack(activePage));
    });
    const destination = () => ({ ...matches(), queryString: location()[1] ?? "" });
    type Destination = ReturnType<typeof destination>;

    const preload = createRoutePreloader();
    function prepare(next: Destination) {
        const components = [next.page, next.overlay].flatMap((match) =>
            match ? [...match.layouts, match.component] : [],
        );
        return preload(components);
    }

    // Publish parameters before the new component reads them during initialization.
    function commit({ page, overlay, queryString }: Destination) {
        const previous = activePage();
        const current = page ?? (previous && isRegistered(routes, previous) ? previous : null);
        setActivePage(current);

        setQueryStore(reconcile(Object.fromEntries(new URLSearchParams(queryString))));
        setParamsStore(reconcile({ ...current?.params, ...overlay?.params }));
    }

    const transition = createRouteTransition(destination, prepare, commit);
    const activeOverlay = () => transition.data()?.overlay;

    return (
        <RouteErrorContext.Provider
            value={{
                get error() {
                    return transition.error();
                },
                get fallback() {
                    return props.errorFallback;
                },
                retry: transition.retry,
            }}
        >
            <QueryContext.Provider value={queryStore}>
                <ParamsContext.Provider value={paramsStore}>
                    <div style={{ display: "none" }} aria-hidden="true">
                        <IsActiveContext.Provider value={() => false}>
                            {props.children}
                        </IsActiveContext.Provider>
                    </div>

                    <Show when={hasRegistered()}>
                        <Show when={transition.error() !== undefined && !activePage()}>
                            <RouteError standalone />
                        </Show>
                        <Show when={!activePage() && transition.pending()}>
                            <RouteLoading />
                        </Show>
                        <Show when={activePage()}>
                            {(page) => (
                                <div
                                    style={{
                                        display: transition.data()?.page ? "block" : "none",
                                    }}
                                    aria-busy={transition.pending()}
                                >
                                    <RenderBranch
                                        layouts={page().layouts}
                                        component={page().component}
                                        isActive={() => !activeOverlay()}
                                    />
                                </div>
                            )}
                        </Show>

                        <Show when={activeOverlay()}>
                            {(overlay) => (
                                <IsActiveContext.Provider value={() => true}>
                                    <Dynamic component={overlay().component} />
                                </IsActiveContext.Provider>
                            )}
                        </Show>
                    </Show>
                </ParamsContext.Provider>
            </QueryContext.Provider>
        </RouteErrorContext.Provider>
    );
}
