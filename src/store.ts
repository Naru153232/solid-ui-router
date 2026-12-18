import { createSignal, onCleanup, untrack, type Component, type ParentProps } from "solid-js";

export type RouteComponent = Component<ParentProps>;

export type RouteNode = {
    kind: "page" | "overlay";
    path: string;
    component: RouteComponent;
    layouts: RouteComponent[];
    parentPath?: string;
};

export type RouteMatch = RouteNode & { params: Record<string, string> };

// Routes register while their declaring components render, so writes from an owned scope are intended.
export const [routes, setRoutes] = createSignal<RouteNode[]>([], { ownedWrite: true });

export function registerRoute(route: RouteNode): void {
    // Reading the registry must not make conditional route declarations depend on it.
    untrack(() => {
        // Use the updater form: reads return the last committed value until the next flush.
        setRoutes((entries) =>
            entries.some((entry) => entry.kind === route.kind && entry.path === route.path)
                ? entries
                : [...entries, route],
        );

        onCleanup(() => {
            setRoutes((entries) => entries.filter((entry) => entry !== route));
        });
    });
}
