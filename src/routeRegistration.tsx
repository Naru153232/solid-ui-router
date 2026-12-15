import { createContext, useContext, type JSXElement } from "solid-js";
import { registerRoute, type RouteComponent, type RouteNode } from "./store";
import { normalizePath } from "./utils";

const LayoutContext = createContext<RouteComponent[]>([]);
const ParentPathContext = createContext("");

type RouteProps = { path: string; component: RouteComponent };

export function Layout(props: { component: RouteComponent; children: JSXElement }): JSXElement {
    const layouts = [...useContext(LayoutContext), props.component];
    return <LayoutContext.Provider value={layouts}>{props.children}</LayoutContext.Provider>;
}

function register(kind: RouteNode["kind"], path: string, component: RouteComponent): string {
    const parentPath = useContext(ParentPathContext);
    const fullPath = normalizePath(parentPath + "/" + path);
    const layouts = useContext(LayoutContext);

    registerRoute({ kind, path: fullPath, component, layouts: [...layouts], parentPath });
    return fullPath;
}

export function Page(props: RouteProps & { children?: JSXElement }): JSXElement {
    const path = register("page", props.path, props.component);
    return <ParentPathContext.Provider value={path}>{props.children}</ParentPathContext.Provider>;
}

export function Overlay(props: RouteProps): JSXElement {
    register("overlay", props.path.trim().replace(/^\/+/, ""), props.component);
    return null;
}
