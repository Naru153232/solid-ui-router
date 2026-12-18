# solid-ui-router

A browser router for SolidJS that gives overlays their own URLs while keeping the underlying page mounted.

Open a photo, share its URL, and close it without losing the search text you entered in the gallery. Opening the link in a new tab renders both the gallery and the photo.

| URL | What you see |
| --- | --- |
| `/photos` | The gallery |
| `/photos/42` | Photo 42 in a dialog over the gallery |
| `/photos/42?tab=info` | The same dialog with `info` selected |

## Installation

Use SolidJS 2.0 or later (`solid-js` and `@solidjs/web`) and a browser build that supports ES modules. Version 0.1 supports SolidJS 1.9. This package does not support React or server-side rendering.

```sh
npm install solid-ui-router solid-js @solidjs/web
```

To test a local build, follow the [local installation instructions](https://github.com/Naru153232/solid-ui-router/blob/main/CONTRIBUTING.md#test-the-package-in-an-app).

## Your first overlay

Paste this example into `App.tsx` in a SolidJS app. Type into the search field, open the photo, then press Escape. The gallery keeps your search text because it stays mounted throughout the transition.

```tsx
import { onSettled } from "solid-js";
import {
    Routes, Page, Overlay, navigate, replaceNavigate, useParams, useQueryParams,
} from "solid-ui-router";
import "solid-ui-router/styles.css";

function Photos() {
    return (
        <main>
            <h1>Photos</h1>
            <label>Search <input type="search" /></label>
            <button onClick={() => navigate("/photos/:id", { id: "42" }, { tab: "info" })}>
                Open photo 42
            </button>
        </main>
    );
}

function Photo() {
    const params = useParams();
    const query = useQueryParams();
    let dialog!: HTMLDialogElement;

    onSettled(() => dialog.showModal());

    return (
        <dialog ref={dialog} aria-labelledby="photo-title"
            onClose={() => replaceNavigate("/photos")}>
            <h2 id="photo-title">Photo {params.id}</h2>
            <p>Current tab: {query.tab ?? "preview"}</p>
            <button onClick={() => dialog.close()}>Close</button>
        </dialog>
    );
}

export default function App() {
    return (
        <Routes initialPath="/photos">
            <Page path="photos" component={Photos}>
                <Overlay path=":id" component={Photo} />
            </Page>
        </Routes>
    );
}
```

The router decides when to render the overlay. The native `<dialog>` handles focus and Escape. Closing the dialog calls `replaceNavigate("/photos")` so visitors who opened a shared link can return to the gallery even without a previous history entry.

The optional CSS import styles the built-in loading and error messages.

## Route components

Mount one `Routes` component per app. The route registry and parameter stores are shared across the app.

| Component | Behavior |
| --- | --- |
| `Routes` | Replaces `/` with `initialPath` when provided. |
| `Page` | Renders `component` when the URL matches `path`. Child paths extend the parent path. |
| `Overlay` | Renders a component at a child URL while keeping the parent page mounted. |
| `Layout` | Wraps descendant pages in a shared component. Render `props.children` inside the layout. |
| `Navigate` | Navigates to `href` on mount. |

The router matches paths one segment at a time. If two page patterns match, the later declaration wins. For example, declare `photos/new` after `photos/:id` to give the static route priority. Unmatched URLs have no built-in 404 page.

## Navigation and parameters

| API | Behavior |
| --- | --- |
| `navigate(path, params?, query?)` | Resolves from the site root and adds a history entry. |
| `replaceNavigate(path, params?, query?)` | Resolves from the site root and replaces the current entry. |
| `push(path, params?, query?)` / `replace(...)` | Adds or replaces an entry relative to the current path. From `/photos/view/42`, calling `replace("view/43")` takes you to `/photos/view/43`. |
| `back()` | Goes back one entry in browser history. |
| `usePathname()` | Returns the current path, including the query string. |
| `useParams()` / `useQueryParams()` | Returns a reactive store of path or query parameters for the displayed route. |
| `useIsActive()` | Returns an accessor. On the parent page, it returns `false` while an overlay is open. |

Read properties in JSX to track changes, as in `const params = useParams()` followed by `{params.id}`. Path parameters stay URL-encoded. If a query key appears more than once, the last value wins.

## Preloading and retries

When a destination component exposes `preload()`, the router keeps the current page and its parameters in place until loading finishes. If you navigate again while a request is pending, only the latest navigation can update the view.

If preloading fails, the router displays a message and a retry button. The built-in messages are in Japanese. Pass an `errorFallback` component to customize the error screen.

```tsx
<Routes
    errorFallback={({ retry }) => (
        <button type="button" onClick={retry}>Could not load this page. Try again</button>
    )}
>
    <Page path="/photos" component={Photos} />
</Routes>
```

Calling `retry` runs the preload step again. If a component caches a rejected promise, you may need to reload the page. Use SolidJS’s `ErrorBoundary` for errors thrown during rendering.

## Deployment

Configure your server to serve the app’s `index.html` for route URLs such as `/photos/42`. This lets visitors open shared links and refresh the page directly.

## Contributing

See the [development guide](https://github.com/Naru153232/solid-ui-router/blob/main/CONTRIBUTING.md) for setup, tests, and local package installation.

## License

[MIT](https://github.com/Naru153232/solid-ui-router/blob/main/LICENSE)
