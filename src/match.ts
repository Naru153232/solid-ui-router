import type { RouteMatch, RouteNode } from "./store";

function segments(path: string): string[] {
    return path.split("/").filter(Boolean);
}

function matchSegments(pattern: string, path: string[], exact: boolean) {
    if (pattern === "*") return {};

    const parts = segments(pattern);
    if (parts.length > path.length || (exact && parts.length !== path.length)) return null;

    const params: Record<string, string> = {};
    for (let index = 0; index < parts.length; index++) {
        const part = parts[index];
        if (part.startsWith(":")) {
            params[part.slice(1)] = path[index];
        } else if (part !== path[index]) {
            return null;
        }
    }
    return params;
}

export function matchPath(
    pattern: string,
    pathname: string,
    exact = true,
): Record<string, string> | null {
    return matchSegments(pattern, segments(pathname), exact);
}

export function isRegistered(routes: RouteNode[], page: RouteMatch): boolean {
    return routes.some(
        (route) =>
            route.kind === "page" && route.path === page.path && route.component === page.component,
    );
}

function overlayParent(
    routes: RouteNode[],
    overlay: RouteMatch,
    pathname: string,
    previous: RouteMatch | null,
): RouteMatch | null {
    const parent = routes.find(
        (route) => route.kind === "page" && route.path !== "/" && route.path === overlay.parentPath,
    );
    if (parent) {
        return { ...parent, params: matchPath(parent.path, pathname, false) ?? overlay.params };
    }

    if (previous && isRegistered(routes, previous)) return previous;

    // A direct link has no previous page. Prefer the longest matching prefix.
    let first: RouteNode | undefined;
    let closest: RouteNode | undefined;
    for (const route of routes) {
        if (route.kind !== "page") continue;
        first ??= route;
        if (
            route.path !== "/" &&
            pathname.startsWith(route.path + "/") &&
            route.path.length > (closest?.path.length ?? 0)
        ) {
            closest = route;
        }
    }
    if (closest) {
        return { ...closest, params: matchPath(closest.path, pathname, false) ?? overlay.params };
    }
    return first ? { ...first, params: {} } : null;
}

export function matchRoutes(routes: RouteNode[], pathname: string, previous: RouteMatch | null) {
    const path = segments(pathname);
    let page: RouteMatch | null = null;
    let overlay: RouteMatch | null = null;

    // Later declarations win when multiple patterns match.
    for (let index = routes.length - 1; index >= 0; index--) {
        const route = routes[index];
        if (route.kind === "page" && page) continue;
        if (route.kind === "overlay" && overlay) continue;

        const params = matchSegments(route.path, path, true);
        if (!params) continue;

        if (route.kind === "page") page = { ...route, params };
        else overlay = { ...route, params };
        if (page && overlay) break;
    }

    if (overlay && !page) page = overlayParent(routes, overlay, pathname, previous);
    return { page, overlay };
}
