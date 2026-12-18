import {
    createContext,
    useContext,
    createMemo,
    createEffect,
    createSignal,
    type Component,
    type Element as JSXElement,
    Show,
    onSettled,
    untrack,
    createStore,
} from "solid-js";
import { Dynamic } from "@solidjs/web";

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

/** Replaces every key in a flat record, updating only the keys whose values change. */
function replaceEntries(next: Record<string, string>) {
    return (draft: Record<string, string>): void => {
        for (const key of Object.keys(draft)) {
            if (!(key in next)) delete draft[key];
        }
        for (const [key, value] of Object.entries(next)) {
            if (draft[key] !== value) draft[key] = value;
        }
    };
}

export function Navigate(props: { href: string }): JSXElement {
    onSettled(() => {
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

    onSettled(() => {
        setHasRegistered(true);
    });

    // Initial Redirect
    createEffect(
        () => (hasRegistered() && props.initialPath ? { currentPath: path(), initialPath: props.initialPath } : null),
        (redirect) => {
            if (!redirect) return;

            const targetPath = normalizePath(redirect.initialPath);

            if ((redirect.currentPath === "/" || redirect.currentPath === "") && targetPath !== "/") {
                replaceNavigate(targetPath);
            }
        },
    );

    // Only a committed page can serve as the background of an overlay.
    const [activePage, setActivePage] = createSignal<RouteMatch | null>(null);
    const matches = createMemo(() => {
        if (!hasRegistered()) return { page: null, overlay: null };
        return matchRoutes(routes(), path(), untrack(activePage));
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
        const current = page ?? (previous && isRegistered(routes(), previous) ? previous : null);
        setActivePage(current);

        setQueryStore(replaceEntries(Object.fromEntries(new URLSearchParams(queryString))));
        setParamsStore(replaceEntries({ ...current?.params, ...overlay?.params }));
    }

    const transition = createRouteTransition(destination, prepare, commit);
    const activeOverlay = () => transition.data()?.overlay;

    return (
        <RouteErrorContext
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
            <QueryContext value={queryStore}>
                <ParamsContext value={paramsStore}>
                    <div style={{ display: "none" }} aria-hidden="true">
                        <IsActiveContext value={() => false}>{props.children}</IsActiveContext>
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
                                    aria-busy={transition.pending() ? "true" : "false"}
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
                                <IsActiveContext value={() => true}>
                                    <Dynamic component={overlay().component} />
                                </IsActiveContext>
                            )}
                        </Show>
                    </Show>
                </ParamsContext>
            </QueryContext>
        </RouteErrorContext>
    );
}
