import { createSignal, type Accessor } from "solid-js";

function readLocation(): string {
    return window.location.pathname + window.location.search;
}

const [currentLocation, setCurrentLocation] = createSignal(
    typeof window === "undefined" ? "/" : readLocation(),
);

export const usePathname: Accessor<string> = currentLocation;

if (typeof window !== "undefined") {
    window.addEventListener("popstate", () => setCurrentLocation(readLocation()));
}

function buildURL(
    path: string,
    params: Record<string, string>,
    query: Record<string, unknown>,
    isRelative: boolean,
): string {
    let resultPath = path;

    Object.entries(params).forEach(([key, value]) => {
        resultPath = resultPath.split(":" + key).join(encodeURIComponent(value));
    });

    const currentPath = window.location.pathname;

    let finalPath = "";

    if (isRelative) {
        const pathSegments = resultPath.split("/").filter(Boolean);
        const firstSegment = pathSegments[0];

        if (currentPath.includes("/" + firstSegment)) {
            const baseParent = currentPath.split(firstSegment)[0];
            finalPath = baseParent + resultPath.replace(/^\//, "");
        } else {
            const base = currentPath.endsWith("/") ? currentPath : currentPath + "/";
            finalPath = base + resultPath.replace(/^\//, "");
        }
    } else {
        finalPath = resultPath.startsWith("/") ? resultPath : "/" + resultPath;
    }

    const [pathPart, existingQueryStr] = finalPath.split("?");
    const searchParams = new URLSearchParams(existingQueryStr || "");

    Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            searchParams.set(key, String(value));
        }
    });

    const queryString = searchParams.toString();

    return queryString ? `${pathPart}?${queryString}` : pathPart;
}

export function push(
    path: string,
    params: Record<string, string> = {},
    query: Record<string, unknown> = {},
): void {
    const target = buildURL(path, params, query, true);
    window.history.pushState({ path: target }, "", target);
    setCurrentLocation(target);
}

export function replace(
    path: string,
    params: Record<string, string> = {},
    query: Record<string, unknown> = {},
): void {
    const target = buildURL(path, params, query, true);
    window.history.replaceState({ path: target }, "", target);
    setCurrentLocation(target);
}

export function replaceNavigate(
    path: string,
    params: Record<string, string> = {},
    query: Record<string, unknown> = {},
): void {
    const target = buildURL(path, params, query, false);
    window.history.replaceState({ path: target }, "", target);
    setCurrentLocation(target);
}

export function navigate(
    path: string,
    params: Record<string, string> = {},
    query: Record<string, unknown> = {},
): void {
    const target = buildURL(path, params, query, false);
    window.history.pushState({ path: target }, "", target);
    setCurrentLocation(target);
}

export function back(): void {
    window.history.back();
}
