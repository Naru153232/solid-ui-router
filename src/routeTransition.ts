import { createEffect, createSignal, onCleanup, untrack, type Accessor } from "solid-js";

import type { RouteComponent } from "./store";

type PreloadableComponent = RouteComponent & { preload?: () => Promise<unknown> };

export function createRoutePreloader(): (components: RouteComponent[]) => Promise<void> | void {
    const loaded = new WeakSet<RouteComponent>();
    const pending = new WeakMap<RouteComponent, Promise<void>>();

    return (components) => {
        const requests: Promise<void>[] = [];

        for (const component of new Set(components)) {
            const preload = (component as PreloadableComponent).preload;

            if (!preload || loaded.has(component)) {
                continue;
            }

            let request = pending.get(component);

            if (!request) {
                request = Promise.resolve()
                    .then(() => preload())
                    .then(() => {
                        loaded.add(component);
                    })
                    .finally(() => pending.delete(component));
                pending.set(component, request);
            }

            requests.push(request);
        }

        if (requests.length) {
            return Promise.all(requests).then(() => undefined);
        }
    };
}

export function createRouteTransition<T>(
    source: Accessor<T>,
    prepare: (next: T) => Promise<void> | void,
    onCommit?: (next: T) => void,
): {
    data: Accessor<T | undefined>;
    pending: Accessor<boolean>;
    error: Accessor<unknown>;
    retry: () => void;
} {
    const [data, setData] = createSignal<T>();
    const [pending, setPending] = createSignal(false);
    const [error, setError] = createSignal<unknown>();
    let generation = 0;

    const load = (next: T): void => {
        const requestGeneration = ++generation;
        setError(undefined);

        const commit = (): void => {
            if (requestGeneration !== generation) return;
            // Writes are batched until the next flush, so the commit lands as one update.
            onCommit?.(next);
            setData(() => next);
            setPending(false);
        };
        const fail = (reason: unknown): void => {
            if (requestGeneration !== generation) return;
            setError(() => reason ?? new Error("Route preload failed"));
            setPending(false);
        };

        try {
            const preparation = prepare(next);

            if (preparation) {
                setPending(true);
                void preparation.then(commit, fail);
            } else {
                commit();
            }
        } catch (reason) {
            fail(reason);
        }
    };

    // The compute phase tracks the destination; the apply phase runs untracked.
    createEffect(source, (next) => load(next));
    onCleanup(() => {
        generation += 1;
    });

    return { data, pending, error, retry: () => load(untrack(source)) };
}
