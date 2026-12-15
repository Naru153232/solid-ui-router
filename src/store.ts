import { createSignal, onCleanup, untrack, type Component, type ParentProps } from "solid-js";
import { createStore } from "solid-js/store";

export type RouteComponent = Component<ParentProps>;

export type RouteNode = {
    kind: "page" | "overlay";
    path: string;
    component: RouteComponent;
    layouts: RouteComponent[];
    parentPath?: string;
};

export type RouteMatch = RouteNode & { params: Record<string, string> };

export const [routes, setRoutes] = createStore<RouteNode[]>([]);
export const [routesCount, setRoutesCount] = createSignal(0);

export function registerRoute(route: RouteNode): void {
    // Reading the registry must not make conditional route declarations depend on it.
    untrack(() => {
        if (routes.some((entry) => entry.kind === route.kind && entry.path === route.path)) {
            return;
        }

        setRoutes(routes.length, route);
        setRoutesCount(routes.length);

        onCleanup(() => {
            setRoutes((entries) => entries.filter((entry) => entry !== route));
            setRoutesCount(routes.length);
        });
    });
}
