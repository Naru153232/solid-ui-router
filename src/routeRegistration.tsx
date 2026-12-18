import { createContext, untrack, useContext, type Element as JSXElement } from "solid-js";
import { registerRoute, type RouteComponent, type RouteNode } from "./store";
import { normalizePath } from "./utils";

const LayoutContext = createContext<RouteComponent[]>([]);
const ParentPathContext = createContext("");

type RouteProps = { path: string; component: RouteComponent };

export function Layout(props: { component: RouteComponent; children: JSXElement }): JSXElement {
    // Route declarations are static: read the component once, as in Page and Overlay.
    const layouts = [...useContext(LayoutContext), untrack(() => props.component)];
    return <LayoutContext value={layouts}>{props.children}</LayoutContext>;
}

function register(kind: RouteNode["kind"], path: string, component: RouteComponent): string {
    const parentPath = useContext(ParentPathContext);
    const fullPath = normalizePath(parentPath + "/" + path);
    const layouts = useContext(LayoutContext);

    registerRoute({ kind, path: fullPath, component, layouts: [...layouts], parentPath });
    return fullPath;
}

export function Page(props: RouteProps & { children?: JSXElement }): JSXElement {
    const path = untrack(() => register("page", props.path, props.component));
    return <ParentPathContext value={path}>{props.children}</ParentPathContext>;
}

export function Overlay(props: RouteProps): JSXElement {
    untrack(() => register("overlay", props.path.trim().replace(/^\/+/, ""), props.component));
    return null;
}
