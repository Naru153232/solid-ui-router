# Contributing to solid-overlay-router

## Set up the project

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run check
```

The check script runs TypeScript, executes the Vitest suite in jsdom, and builds the ES module, type declarations, and CSS. Run `npm test` to execute just the tests.

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/index.ts` | Public exports |
| `src/router.tsx` | Resolves destinations and updates the view and parameters together |
| `src/routeRegistration.tsx`, `src/store.ts` | Registers and removes pages, layouts, and overlays |
| `src/history.ts`, `src/match.ts`, `src/utils.ts` | Updates browser history, matches URLs, and normalizes paths |
| `src/routeTransition.ts` | Preloads components, shares pending requests, and discards stale results |
| `src/routeView.tsx`, `src/styles.module.css` | Renders layouts, pages, loading states, and retry controls |
| `tests/` | Navigation and lifecycle regression tests |

## Test a change

For a bug fix, add a regression test that starts at the affected URL and reproduces the navigation sequence. For transition changes, check that navigating away during a pending request ignores stale results, browser history works, and opening an overlay preserves the parent page.

## Test the package in an app

1. Run `npm pack` in the repository root to build the package and create a `.tgz` archive.
2. In your SolidJS app, run `npm install /path/to/solid-overlay-router-0.1.0.tgz` using the actual archive path.
3. Try the [README example](./README.md#your-first-overlay). Open the photo from the gallery and then load its URL directly in a new tab.

Keep the generated `dist/` directory and `.tgz` archive out of version control.
