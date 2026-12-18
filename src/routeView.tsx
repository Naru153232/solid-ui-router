import {
    createContext,
    createMemo,
    Show,
    useContext,
    type Component,
    type Element as JSXElement,
} from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { RouteComponent } from "./store";
import styles from "./styles.module.css";

export const IsActiveContext = createContext<() => boolean>(() => false);
export const useIsActive = (): (() => boolean) => useContext(IsActiveContext);

export type RouteErrorProps = {
    error: unknown;
    retry: () => void;
};

// A null default keeps RouteError usable outside Routes (default-less contexts throw in Solid 2).
export const RouteErrorContext = createContext<
    | (RouteErrorProps & {
          fallback?: Component<RouteErrorProps>;
      })
    | null
>(null);

function RouteContent(props: { component: RouteComponent }): JSXElement {
    const routeError = useContext(RouteErrorContext);

    return (
        <>
            <div style={{ display: routeError?.error !== undefined ? "none" : "contents" }}>
                <Dynamic component={props.component} />
            </div>
            <Show when={routeError?.error !== undefined}>
                <RouteError />
            </Show>
        </>
    );
}

function RenderRouteLevel(props: {
    layouts: RouteComponent[];
    component: RouteComponent;
    depth: number;
}): JSXElement {
    const layout = createMemo(() => props.layouts[props.depth]);

    return (
        <Show when={layout()} fallback={<RouteContent component={props.component} />}>
            {(component) => (
                <Dynamic component={component()}>
                    <RenderRouteLevel
                        layouts={props.layouts}
                        component={props.component}
                        depth={props.depth + 1}
                    />
                </Dynamic>
            )}
        </Show>
    );
}

export function RenderBranch(props: {
    layouts: RouteComponent[];
    component: RouteComponent;
    isActive: () => boolean;
}): JSXElement {
    return (
        <IsActiveContext value={props.isActive}>
            <RenderRouteLevel layouts={props.layouts} component={props.component} depth={0} />
        </IsActiveContext>
    );
}

function DefaultError(props: RouteErrorProps): JSXElement {
    return (
        <>
            <p>画面を読み込めませんでした。もう一度お試しください。</p>
            <button type="button" onClick={props.retry}>
                再試行
            </button>
        </>
    );
}

export function RouteError(props: { standalone?: boolean }): JSXElement {
    const context = useContext(RouteErrorContext);
    if (!context) return null;

    return (
        <div
            class={[styles.error, { [styles.standalone]: props.standalone }]}
            data-route-error
            role="alert"
        >
            <Dynamic
                component={context.fallback ?? DefaultError}
                error={context.error}
                retry={context.retry}
            />
        </div>
    );
}

export function RouteLoading(): JSXElement {
    return (
        <main class={styles.status} role="status">
            画面を読み込んでいます…
        </main>
    );
}
