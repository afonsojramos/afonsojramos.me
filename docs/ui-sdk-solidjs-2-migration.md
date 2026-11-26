# Migration Research: UI SDK, SolidJS 2.0, and Vite+ (`afonsojramos.me` and `status.afonsojramos.me`)

**Research date:** 2026-11-26  
**Scope:** Primary-source feasibility audit and migration plan for:

1. `afonsojramos.me` (`/Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4`)
2. `status.afonsojramos.me` (`/Users/afonsoramos/dev/github/status`)

This report covers three coupled initiatives: adopting **UI SDK** (`https://ui-sdk.dev/`), upgrading to **SolidJS 2.0**, and consolidating the JavaScript toolchain on **Vite+** (`vite-plus`, including `tsrs` and evaluating removal of `nub`, `mise`, and `hk`).

> **Epistemic convention:** Statements citing direct URLs or local `file:line` references are verified primary-source facts collected on 2026-11-26. Any runtime behavior or migration consequence that has not yet been executed in a branch is explicitly marked **[Inference]** or **[Needs runtime verification]**.

---

## Executive Summary & Readiness Verdict

| Site                         | Vite+ Toolchain Consolidation (`vite-plus`, `pnpm`, `vp hooks`)                                                                                                                         | SolidJS 2.0 + UI SDK Migration                                                                                                                                              | Overall Verdict                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **`status.afonsojramos.me`** | **Go (Ready Now)** with a decision needed on 3 GitHub Actions workflow linters (`actionlint`, `pinact`, `zizmor`) if `mise.toml` is deleted                                             | **Conditional Go (Ready Now)** using Option A (keep Elysia + Cloudflare Workers + `@solidjs/vite-plugin` transform-only SSR)                                                | **Conditional Go (Ready Now)**                          |
| **`afonsojramos.me`**        | **Conditional Go (Ready Now)** for `vp check` / `vp fmt` / `vp lint` / `vp staged` / `vp env` (removing `mise.toml` and `hk.pkl`); verify `astro build` under `vite-plus` Vite override | **Blocked on npm publication** of `@astrojs/solid-js@8.0.0` and `@astrojs/solid-js-renderer@0.2.0` (merged on `withastro/astro` `main`, queued in open release PR `#18783`) | **Blocked (Solid 2/UI SDK); Ready Now (Vite+ tooling)** |

### Key Findings at a Glance

1. **SolidJS 2.0 is GA on npm (`solid-js@2.0.4`, `@solidjs/web@2.0.4`, `@solidjs/vite-plugin@3.0.1`), and UI SDK's Solid adapter (`@ui-sdk/solid@0.1.0-beta.17`) strictly targets Solid 2.0.** Both `@ui-sdk/solid` and `@ui-sdk/core` are at `0.1.0-beta.17` (Apache-2.0, subject to Vercel Public Beta Terms).
2. **`afonsojramos.me` has one hard upstream release gate.** Solid 2.0 support in Astro (`withastro/astro` PR `#17891`, commit `6fb274e`) was merged to `main` on 2026-11-18, replacing `vite-plugin-solid` with `@solidjs/vite-plugin@^3.0.1`. However, npm still serves `@astrojs/solid-js@7.1.6` (`peerDependencies: { "solid-js": "^1.9.13" }`). `@astrojs/solid-js@8.0.0`, `@astrojs/solid-js-renderer@0.2.0`, and `astro@7.4.14` are queued in open Changesets release PR [`withastro/astro#18783`](https://github.com/withastro/astro/pull/18783) (last updated `2026-11-26T13:47:13Z`). Once that PR merges and publishes, `afonsojramos.me` has a clean migration path across all 7 Solid `.tsx` files, eliminating `@kobalte/core`, `ui.config.json`, `embla-carousel-solid`, and `embla-carousel-autoplay`.
3. **`status.afonsojramos.me` is unblocked today, provided it uses Solid 2 + `@solidjs/vite-plugin` directly inside its existing Elysia Worker.** SolidStart (`@solidjs/start@2.2.3`) still pins `solid-js@^1.9.15` and `vite-plugin-solid@^2.11.13`, so SolidStart is disqualified. Keeping Elysia + `@cloudflare/vite-plugin@1.70.2` + `@solidjs/vite-plugin@3.0.1` (`ssr: true`, without `start` mode) preserves `scheduled()`, `caches.default` 30-second edge caching, `/healthz`, `/status.json`, strict SHA-256 CSP, and zero-JS SSR fallback, while replacing `@kitajs/html` and deleting the 140-line custom DOM reconciler (`src/client/status-updates.ts`).
4. **Cloudflare Vitest 5 compatibility needs one concrete runtime check in `status`.** `vite-plus@1.8.0` bundles `vitest@5.1.1`. Upgrading `@cloudflare/vitest-plugin` from `1.3.3` to `1.9.2` adds `vitest: "^4.1.0 || ^5.0.0"` peer support, but open issue [`cloudflare/workers-sdk#16331`](https://github.com/cloudflare/workers-sdk/issues/16331) reports `workerd` exiting early under Vitest 5 when a setup file imports `cloudflare:test` (`status/test/apply-migrations.ts` does exactly this).
5. **Vite+ (`vite-plus@1.8.0`) bundles `vite` (`@voidzero-dev/vite-plus-core@8.3.8001`), `vitest@5.1.1`, `oxlint@1.94.0`, `oxfmt@0.79.0`, and `tsrs@7.1.0-beta.tsrs4`.** Switching `status` from `nub` back to `pnpm` is straightforward (it already commits `pnpm-lock.yaml`). `vp env` + `vp hooks` + `vp staged` can completely replace `mise.toml` and `hk.pkl` in `afonsojramos.me`, and replace everything in `status` except three external GitHub Actions linters (`actionlint`, `pinact`, `zizmor`) and generic EOF/whitespace hooks on non-Oxfmt files such as `.sql`.

---

## 1. UI SDK (`ui-sdk.dev`) Findings

Primary sources inspected:

- Official repository: [`https://github.com/vercel-labs/ui`](https://github.com/vercel-labs/ui)
- Official docs and agent manifests: [`https://ui-sdk.dev/llms.txt`](https://ui-sdk.dev/llms.txt), [`https://ui-sdk.dev/docs/solid/llms.txt`](https://ui-sdk.dev/docs/solid/llms.txt)
- Official Solid setup prompt: [`vercel-labs/ui/apps/docs/content/shared/setup-prompt/solid.mdx`](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/shared/setup-prompt/solid.mdx) and [`apps/docs/lib/setup-prompts.ts`](https://github.com/vercel-labs/ui/blob/main/apps/docs/lib/setup-prompts.ts)
- Official agent skill: [`vercel-labs/ui/packages/core/skills/ui-sdk/SKILL.md`](https://github.com/vercel-labs/ui/blob/main/packages/core/skills/ui-sdk/SKILL.md)
- Component docs: [`https://ui-sdk.dev/docs/solid/components/{carousel,popover,dialog,hover-card,tooltip,button,preferences}.md`](https://ui-sdk.dev/docs/solid/llms.txt)
- npm manifests for `@ui-sdk/core` and `@ui-sdk/solid`

### 1.1 Packages, Versions, and Maturity

- **`@ui-sdk/core@0.1.0-beta.17`** ([npm](https://www.npmjs.com/package/@ui-sdk/core)): Zero runtime dependencies. Framework-free behavioral primitives, state machines, focus management, top-layer popups, shortcut registry, and storage/preferences helpers.
- **`@ui-sdk/solid@0.1.0-beta.17`** ([npm](https://www.npmjs.com/package/@ui-sdk/solid)): SolidJS 2.0 adapter exporting 54+ subpath entries (components and utilities).
  - `peerDependencies`: `"@solidjs/web": "^2.0.0"`, `"@ui-sdk/core": "^0.1.0-beta.17"`, `"solid-js": "^2.0.0"`.
  - Exports a `"solid"` condition pointing to `./dist/solid/*.jsx` (source JSX compiled by the host application's `@solidjs/vite-plugin` so SSR and client transforms match the host).
- **License & Beta Notice:** Both packages are Apache-2.0, and the repository README notes that UI SDK is in public beta under Vercel Public Beta Terms, meaning APIs and behavior can still change before `1.0.0`. Component docs also note that automated cross-framework browser tests currently list React, Vue, and Web Components (`ui-sdk.dev/docs/solid/components/popover.md`), so Solid 2 behavior should be verified with our own tests on every upgraded surface.

### 1.2 Mandatory Setup Requirements from the Official UI SDK Solid Prompt

The official Solid setup prompt ([`solid.mdx`](https://github.com/vercel-labs/ui/blob/main/apps/docs/content/shared/setup-prompt/solid.mdx)) prescribes five concrete requirements:

1. **Solid 2.0 prerequisite:** Requires `solid-js@^2.0.0` and `@solidjs/web@^2.0.0`.
2. **Install both packages:** `pnpm add @ui-sdk/solid @ui-sdk/core`. (Repos with Renovate or pnpm release-age policies must account for frequent `0.1.0-beta.x` releases; `status/.github/renovate.json:10` sets `minimumReleaseAge: "7 days"`.)
3. **Vite dev dependency exclusion (critical):** Add `optimizeDeps: { exclude: ["@ui-sdk/core"] }` to Vite config so the app and `@ui-sdk/solid` share one copy of `@ui-sdk/core` in development. Without this, `@ui-sdk/solid` components fail at runtime in dev mode because separate bundled copies do not share internal context/registry state.
4. **CSS cascade layer declaration (critical for Tailwind CSS v4):** Place `@layer ui-sdk;` as the very first statement in the global stylesheet, **before** `@import "tailwindcss";`. This puts UI SDK's minimal injected structural CSS at the lowest cascade priority so Tailwind utilities override it cleanly. Optional prebuilt styles can be imported via `@import "@ui-sdk/core/web.css" layer(components);`.
5. **Agent guidance:** Install the official skill (`npx skills@latest add vercel-labs/ui --skill ui-sdk`) and add a short pointer in `AGENTS.md` directing agents to read `node_modules/@ui-sdk/solid/docs/llms.txt` before using UI SDK components (and `core.md` + `rendering.md` when authoring custom primitives).

### 1.3 Core Architecture, Idioms, and Styling Model

- **Subpath imports only:** Always import from `@ui-sdk/solid/<component>` (for example, `@ui-sdk/solid/popover`, `@ui-sdk/solid/carousel`, `@ui-sdk/solid/dialog`, `@ui-sdk/solid/tooltip`), never from the package root.
- **Polymorphism via `render`, never `as`:** Every part accepts `render={(props, state) => <a {...props} />}` instead of Kobalte's `as` prop.
- **Styling via `data-slot`, state attributes, and CSS custom properties:**
  - Slot selectors: `[data-slot="popover-content"]`, `[data-slot="dialog-content"]`, `[data-slot="tooltip-content"]`, `[data-slot="button"]`, etc.
  - Lifecycle/transition attributes: `data-open`, `data-closed`, `data-starting-style`, `data-ending-style`, `data-side`, `data-align`, `data-instant`, `data-pending`, `data-disabled`, `data-presentation`.
  - Geometry variables: `--transform-origin`, `--anchor-width`, `--anchor-height`, `--available-width`, `--available-height`, `--arrow-offset`, `--carousel-progress`, `--carousel-item-progress`, `--carousel-interval`, `--sheet-backdrop`.
- **Native Top Layer (no `<Portal>` required):** `Popover`, `Dialog`, `HoverCard`, and `Tooltip` render in place in the DOM and promote themselves via the browser's native Top Layer (Popover API / `<dialog>`). No root provider or `<Portal>` wrapper is needed.
- **Controllers for shared/external triggers:** `createTooltipController<Payload>()`, `createPopoverController<Payload>()`, and `createDialogController<Payload>()` let a single overlay instance serve hundreds of triggers (critical for `status.afonsojramos.me`'s 1,530 daily uptime bars).

### 1.4 SSR, Hydration, CSP, and Cloudflare Workers

- **SSR & Hydration:** `@ui-sdk/solid` renders cleanly under Solid 2 SSR (`renderToString` / `renderToStream` + `hydrate`). `Carousel` uses native CSS scroll snapping so slides are scrollable even before hydration or without JS. `Preferences` emits a pre-paint inline script on the server and supports a `nonce` prop (`ui-sdk.dev/docs/solid/components/preferences.md`).
- **CSP and runtime style injection ([`ui-sdk.dev/docs/solid/llms.txt`](https://ui-sdk.dev/docs/solid/llms.txt)):**
  - UI SDK injects a small stylesheet into `@layer ui-sdk` at runtime.
  - Under a strict CSP where `style-src` disallows `'unsafe-inline'`, UI SDK reads `<meta property="csp-nonce" nonce="..." />` to attach a nonce to injected `<style>` tags.
  - Alternatively, including `<meta property="csp-nonce" />` **without** a `nonce` attribute tells UI SDK to use `document.adoptedStyleSheets` (Constructable Stylesheets), which CSP does not block.
  - For `status.afonsojramos.me`, `src/http.ts:5` already permits `style-src 'unsafe-inline'` (because it inlines its CSS), while `script-src` is locked down to `'self' 'sha256-...'`. Thus UI SDK's style injection works immediately; only **inline `<script>` tags** (Solid's hydration script or UI SDK's `Preferences` script) require SHA-256 hashing or nonces.
- **Cloudflare Workers (`workerd`) compatibility:** `@ui-sdk/core` has zero Node-only dependencies (pure TypeScript + guarded browser DOM checks). **[Needs runtime verification]:** Verify SSR of every used `@ui-sdk/solid/*` component inside `workerd` via Vitest (`@cloudflare/vitest-plugin`) during implementation.

### 1.5 Primitives Relevant to Both Sites

| Primitive / Utility               | Import Path                                                                              | Relevant Site(s)                                       | Key Capabilities Verified from Primary Docs                                                                                                                                                                                                                                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Carousel**                      | `@ui-sdk/solid/carousel`                                                                 | `afonsojramos.me`                                      | Native CSS scroll snap, `loop`, `defaultPlaying`, `interval={5000}`, `CarouselPlayToggle`, `CarouselPrevious`/`CarouselNext`, `CarouselIndicatorGroup`, auto-pause on hover/focus/hidden tab/offscreen/touch, respects `prefers-reduced-motion`, `--carousel-progress`. Replaces Embla completely.                                        |
| **Popover**                       | `@ui-sdk/solid/popover`                                                                  | `afonsojramos.me`                                      | Top Layer positioning (`side`, `align`, `anchor`, `sideOffset`, `collisionPadding`), `modal` (`false \| "trap-focus" \| true`), `presentation="sheet" \| "auto"` (modal bottom sheet with swipe-to-dismiss and `--sheet-backdrop`), `data-starting-style` / `data-ending-style`. Eliminates Kobalte Popover + manual `<Portal>` backdrop. |
| **Dialog**                        | `@ui-sdk/solid/dialog`                                                                   | `status.afonsojramos.me`, `afonsojramos.me` (optional) | `Dialog`, `DialogTrigger` (supports `shortcut`), `DialogBackdrop`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `DialogShortcut`. Native Top Layer, inert page, focus trap and return, `Escape` and outside-press dismissal.                                                                                       |
| **Button**                        | `@ui-sdk/solid/button`                                                                   | `afonsojramos.me`                                      | Async `onClick` pending state (`data-pending`, `pendingAnnouncement`), `focusableWhenDisabled`, `render` prop for links. Docs explicitly state: _"For a plain click handler, a native `button` is enough."_                                                                                                                               |
| **Field / Input / PasswordInput** | `@ui-sdk/solid/{field,input,password-input}`                                             | `afonsojramos.me` (`LoginForm.tsx`)                    | Automatic label/description/error `aria-*` wiring; `PasswordInput` adds accessible visibility toggle.                                                                                                                                                                                                                                     |
| **Tooltip (Shared)**              | `@ui-sdk/solid/tooltip`                                                                  | `status.afonsojramos.me`                               | `createTooltipController<Payload>()` lets 1 shared `TooltipContent` serve all 1,530 daily bars with Top Layer collision flipping (eliminating `.start`, `.end`, `.narrow-start` CSS edge hacks) and `toggleable` touch option.                                                                                                            |
| **Shortcuts**                     | `@ui-sdk/core/shortcuts` (`registerShortcut`) / `@ui-sdk/solid/shortcuts`                | `status.afonsojramos.me`, `afonsojramos.me` (optional) | Global keyboard shortcut registration (`?`, `t`, `h`, `b`, `m`, `c`) that ignores editable inputs and respects active modal layers.                                                                                                                                                                                                       |
| **Preferences / ColorScheme**     | `@ui-sdk/core` (`createColorScheme`, `createLocalStorage`) + `@ui-sdk/solid/preferences` | `status.afonsojramos.me`, `afonsojramos.me` (optional) | `data-*` attribute syncing + `localStorage` + SSR pre-paint script with `nonce`. Both sites already have custom `document.startViewTransition` diagonal clip-path animations that must be preserved if adopting this.                                                                                                                     |
| **HoverCard**                     | `@ui-sdk/solid/hover-card`                                                               | `afonsojramos.me` (optional)                           | Link-based preview (`<HoverCardTrigger href="...">`) with hover + keyboard focus opening, Escape dismissal, and Top Layer collision flipping.                                                                                                                                                                                             |

---

## 2. SolidJS 2.0 & Ecosystem Compatibility Matrix

All versions below were queried directly from the npm registry and upstream GitHub repositories on 2026-11-26.

| Package                      | Current in `afonsojramos.me`         | Current in `status` | Latest on npm (2026-11-26)                   | Peer Dependencies / Key Constraints                                                                                                                                                     | Solid 2.0 Status                        |
| ---------------------------- | ------------------------------------ | ------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `solid-js`                   | `^1.9.19` (lock: `1.9.19`)           | not installed       | **`2.0.4`** (`v1-latest`: `1.9.20`)          | Node `>=22.12.0`; depends on `@solidjs/signals@^2.0.4`, `seroval@^1.8.0`. No longer exports `/web`, `/store`, or `/jsx-runtime`.                                                        | **GA / Ready**                          |
| `@solidjs/web`               | not installed                        | not installed       | **`2.0.4`**                                  | `peerDependencies: { "solid-js": "^2.0.4" }`. Owns DOM runtime, SSR (`renderToString`, `renderToStream`, `generateHydrationScript`), and JSX types (`jsxImportSource: "@solidjs/web"`). | **GA / Ready**                          |
| `@solidjs/vite-plugin`       | not installed                        | not installed       | **`3.0.1`**                                  | `peerDependencies: { "vite": "^8.0.0 \|\| ^9.0.0", "solid-js": "^2.0.0", "@solidjs/web": "^2.0.0" }`. Default native Oxc compiler (`@solidjs/compiler@^2.0.0`); Babel optional.         | **GA / Ready**                          |
| `vite-plugin-solid`          | transitive `2.11.16`                 | not installed       | `2.11.17`                                    | Solid 1.x only. Superseded by `@solidjs/vite-plugin@3.x` for Solid 2.                                                                                                                   | **Replaced**                            |
| `@solidjs/start`             | not installed                        | not installed       | `2.2.3`                                      | `peerDependencies: { "solid-js": "^1.9.15" }`, `vite-plugin-solid@^2.11.13`.                                                                                                            | **Incompatible (Solid 1 only)**         |
| `@ui-sdk/core`               | not installed                        | not installed       | **`0.1.0-beta.17`**                          | Zero runtime deps.                                                                                                                                                                      | **Beta / Ready**                        |
| `@ui-sdk/solid`              | not installed                        | not installed       | **`0.1.0-beta.17`**                          | `peerDependencies: { "solid-js": "^2.0.0", "@solidjs/web": "^2.0.0", "@ui-sdk/core": "^0.1.0-beta.17" }`.                                                                               | **Beta / Ready**                        |
| `astro`                      | `7.4.12` (lock: `vite@8.3.8`)        | not installed       | **`7.4.13`** (`7.4.14` in PR `#18783`)       | Depends on `vite@^8.3.8`. PR `#17891` updates Solid tsconfig preset to `jsxImportSource: "@solidjs/web"`.                                                                               | **Ready (with `7.4.14`)**               |
| `@astrojs/solid-js`          | `7.1.6`                              | not installed       | **`7.1.6`** (`8.0.0` pending in PR `#18783`) | Published `7.1.6` requires `solid-js@^1.9.13` and `vite-plugin-solid@^2.11.15`. `main` (`8.0.0`) requires `solid-js@^2.0.0`, `@solidjs/web@^2.0.0`, and `@solidjs/vite-plugin@^3.0.1`.  | **BLOCKED until PR `#18783` publishes** |
| `@astrojs/solid-js-renderer` | transitive `0.1.2`                   | not installed       | **`0.1.2`** (`0.2.0` pending in PR `#18783`) | Published `0.1.2` requires `solid-js@^1.9.13`. `main` (`0.2.0`) implements Solid 2 `renderToStream` + `provideRequestEvent`.                                                            | **BLOCKED until PR `#18783` publishes** |
| `@kobalte/core`              | `0.13.14`                            | not installed       | `0.13.14` (`alpha`: `2.0.0-alpha.5`)         | `0.13.14` is Solid 1 only. Being **removed** in favor of `@ui-sdk/solid`.                                                                                                               | **Remove**                              |
| `embla-carousel-solid`       | `9.0.0-rc04`                         | not installed       | `8.6.0` (`next`: `9.0.0-rc04`)               | Both `8.6.0` and `9.0.0-rc04` declare `peerDependencies: { "solid-js": "^1.0.0" }`. No Solid 2 release. Being **removed** in favor of `@ui-sdk/solid/carousel`.                         | **Incompatible -> Remove**              |
| `vite`                       | transitive `8.3.8`                   | `8.3.1`             | `8.4.0`                                      | Replaced by `vite-plus` (`@voidzero-dev/vite-plus-core@8.3.8001`).                                                                                                                      | **Ready**                               |
| `vite-plus`                  | not installed                        | not installed       | **`1.8.0`**                                  | Node `^22.18.0 \|\| ^24.11.0 \|\| >=26.0.0`. Bundles `vite` (`8.3.8001`), `vitest@5.1.1`, `oxlint@1.94.0`, `oxfmt@0.79.0`, `tsrs@7.1.0-beta.tsrs4`.                                     | **Ready**                               |
| `@cloudflare/vite-plugin`    | transitive via `@astrojs/cloudflare` | `1.62.2`            | **`1.70.2`** (`rc`: `2.0.0-rc.5`)            | `peerDependencies: { "vite": "^6.1.0 \|\| ^7.0.0 \|\| ^8.0.0", "wrangler": "^4.168.0" }`. Supported by `@solidjs/vite-plugin@3.0.1`.                                                    | **Ready**                               |
| `@cloudflare/vitest-plugin`  | not installed                        | `1.3.3`             | **`1.9.2`**                                  | `peerDependencies: { "vitest": "^4.1.0 \|\| ^5.0.0" }`. Watch open Vitest 5 issue `#16331` (`cloudflare:test` in setup files).                                                          | **Conditional (verify `#16331`)**       |
| `typescript`                 | `7.0.2`                              | `7.0.2`             | **`7.0.2`**                                  | Supported by `vite-plus@1.8.0` (`^5 \|\| ^6 \|\| ^7`) and `@solidjs/vite-plugin@3.0.1` (uses `typescript@^7.0.2` in its own devDeps).                                                   | **Ready**                               |

### 2.1 SolidJS 2.0 Breaking Changes Affecting Both Repositories

Verified from [`solidjs/solid/documentation/solid-2.0/MIGRATION.md`](https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/MIGRATION.md) and [`packages/solid/CHEATSHEET.md`](https://github.com/solidjs/solid/blob/main/packages/solid/CHEATSHEET.md):

1. **Module split & JSX types:**
   - `solid-js/web` moves to `@solidjs/web` (`render`, `hydrate`, `Portal`, `Dynamic`, `renderToString`, `renderToStream`, `generateHydrationScript`, `isServer`, `isDev`).
   - `solid-js/store` moves into `solid-js` (`createStore`, `reconcile`, etc.).
   - `tsconfig.json` must use `"jsx": "preserve"` and `"jsxImportSource": "@solidjs/web"`.
   - `JSX` and `ComponentProps` types are imported from `@solidjs/web`, not `solid-js`.
2. **Microtask-batched reactive writes:** Signal setters schedule microtask flushes by default; reading a signal immediately after calling its setter returns the previous value unless `flush()` is called.
3. **Split `createEffect` & `onSettled`:**
   - Single-argument `createEffect(fn)` is a runtime error; `on()` is removed. All effects must use the 2-argument split form `createEffect(compute, apply)` where `apply` runs DOM/side effects and returns any cleanup function.
   - `onMount` is replaced by `onSettled` (which can directly return a cleanup function).
4. **`createResource` removed -> async `createMemo` + `<Loading>` + `<Errored>`:**
   - `createResource` does not exist in Solid 2. Replace with an async `createMemo(async () => ...)` wrapped in `<Loading fallback={...}>` (formerly `<Suspense>`) and `<Errored fallback={...}>` (formerly `<ErrorBoundary>`).
5. **Prop helpers:**
   - `splitProps` is replaced by `omit(props, "key1", "key2")`.
   - `mergeProps` is replaced by `merge(...)` (caveat: explicit `undefined` values now override earlier sources, unlike Solid 1's `mergeProps`).
6. **Context:**
   - `<Context.Provider value={...}>` is removed; render `<Context value={...}>` directly.
   - `createContext<T>()` without a default throws `ContextNotFoundError` directly from `useContext(Context)`.
7. **Removed JSX directives & attributes:**
   - `classList`, `use:`, `on:`, `attr:`, and `bool:` are compile errors on native elements. Use `class={["base", { active: cond() }]}` and `ref` callbacks.
   - Lowercase `onclick` sets an HTML attribute instead of an event listener; always use camelCase `onClick`.
8. **Ref callbacks are unowned:** `getOwner()` is `null` inside `ref` callbacks. Register lifecycle cleanups in `onSettled` rather than inside `ref`.
9. **Dev-mode strict checks:** `STRICT_READ_UNTRACKED` catches reactive reads outside tracking scopes (for example, destructuring `props` or reading signals at the top of a component body), and writes inside owned reactive scopes error unless opted into `{ ownedWrite: true }`.
10. **Runtime targets:** Solid 2.0 explicitly supports Cloudflare Workers (`workerd`), Node LTS, and Deno (`solidjs/solid/documentation/solid-2.0/README.md`). Note that `<Portal>` throws on SSR.

### 2.2 Open Upstream Issues Worth Tracking

- **Astro Solid 2 release (`withastro/astro#18783`):** Open Changesets PR releasing `@astrojs/solid-js@8.0.0`, `@astrojs/solid-js-renderer@0.2.0`, and `astro@7.4.14`. Also check [`withastro/astro#18810`](https://github.com/withastro/astro/issues/18810) / PR [`#18849`](https://github.com/withastro/astro/pull/18849) (delayed hydration islands and `_$HY.done`, reported on `7.1.6`) to confirm `client:visible` / `client:idle` behavior once v8 ships.
- **Cloudflare Vitest 5 (`cloudflare/workers-sdk`):**
  - [`#16331`](https://github.com/cloudflare/workers-sdk/issues/16331) (open): Importing `cloudflare:test` inside a Vitest `setupFiles` module can cause `workerd` to exit before the next test file on the same worker under Vitest 5. Directly relevant to `status/test/apply-migrations.ts`.
  - [`#16715`](https://github.com/cloudflare/workers-sdk/issues/16715) (open): `waitOnExecutionContext()` does not wait for imported `waitUntil` from `cloudflare:workers` (used in `status/src/http.ts:1`).
  - [`#16272`](https://github.com/cloudflare/workers-sdk/issues/16272) (open): Performance regression in `@cloudflare/vitest-plugin@1.4+` due to `devalue` escaping.
  - [`#17165`](https://github.com/cloudflare/workers-sdk/issues/17165) (open): Missing `empty-internal.cjs` in `1.9.2` when a dependency's `browser` field maps a module to `false`.

---

## 3. Toolchain Consolidation (`vite-plus` Replacing `nub`, `mise`, and `hk`)

Primary sources inspected:

- [`https://viteplus.dev/llms-full.txt`](https://viteplus.dev/llms-full.txt), [`https://viteplus.dev/guide/migrate`](https://viteplus.dev/guide/migrate), [`https://viteplus.dev/guide/migrate-rules`](https://viteplus.dev/guide/migrate-rules), [`https://viteplus.dev/guide/vitest-v5`](https://viteplus.dev/guide/vitest-v5)
- `vite-plus@1.8.0` npm manifest
- Local configs: `afonsojramos.me/{mise.toml,hk.pkl,package.json,.node-version,pnpm-workspace.yaml,.oxlintrc.json,.oxfmtrc.json,.vscode/settings.json,docs/git-hooks.md}` and `status/{mise.toml,hk.pkl,package.json,pnpm-workspace.yaml,.oxlintrc.json,.oxfmtrc.json,.github/workflows/check.yml,.github/renovate.json,playwright.config.ts,test/browser/database.ts,test/browser/start-server.ts}`

### 3.1 What `vite-plus@1.8.0` and `tsrs` Provide

`vite-plus@1.8.0` (CLI: `vp`) consolidates the JS/TS build, lint, format, typecheck, test, task, runtime, and git-hook stack into one dependency and one `vite.config.ts`:

- **Bundled versions in `vite-plus@1.8.0`:**
  - `vite`: `npm:@voidzero-dev/vite-plus-core@8.3.8001` (Vite 8.3.8 + Rolldown)
  - `vitest`: `5.1.1`
  - `oxlint`: `1.94.0` + `@oxlint/plugins@1.94.0`
  - `oxfmt`: `0.79.0`
  - **`tsrs`**: `7.1.0-beta.tsrs4` (from [`https://github.com/oxc-project/tsrs`](https://github.com/oxc-project/tsrs), VoidZero/Oxc's Rust port of TypeScript 7, native type-checking engine)
  - `lint-staged`: `17.x` (powers `vp staged` + `vp hooks`)
- **How `tsrs` plugs into `vite-plus`:**
  - When `lint.options` in `vite.config.ts` sets `typeAware: true` and `typeCheck: true`, `vp check` (and `vp lint --type-aware --type-check`) runs Oxfmt, Oxlint, and **`tsrs`** type checking together in one pass (`viteplus.dev/llms-full.txt`, Check/Lint section).
  - **Known `tsrs` constraints verified from docs:**
    1. `tsrs` does **not** support `compilerOptions.baseUrl` (neither repo sets `baseUrl`, so no blocker).
    2. `tsrs` checks `.ts`/`.tsx`/`.mts`/`.cts` files using `tsconfig.json`, **not `.astro` templates**. `afonsojramos.me` will still need `astro sync` (to generate `.astro/types.d.ts`) and either `astro check` or `tsc --noEmit` if `.astro` template type checking is desired. **[Needs runtime verification]:** Verify whether `tsrs` resolves `.astro/types.d.ts` cleanly after `astro sync`, and whether `tsrs` covers all 4 separate `tsconfig*.json` files in `status` (`tsconfig.json`, `test/tsconfig.json`, `tsconfig.node.json`, `tsconfig.client.json`) via project references or requires an explicit `vp run typecheck` task.
    3. Watch [`oxc-project/tsrs#945`](https://github.com/oxc-project/tsrs/issues/945) if pnpm's `trustPolicy: no-downgrade` is ever enabled.
- **Migration rule for pnpm (`viteplus.dev/guide/migrate`):** Keep `vite` and `vitest` entries in `package.json` and `pnpm.overrides` pointing to `npm:@voidzero-dev/vite-plus-core@...` and `npm:@voidzero-dev/vite-plus-test@...` (done automatically by `vp migrate --no-interactive`). Keep manifests, lockfile, and `node_modules` intact before running `vp migrate`.
- **pnpm 11/12 + `vp env` requirement (`viteplus.dev/llms-full.txt`):** Add `runtimeOnFail: ignore` and `pmOnFail: ignore` to `pnpm-workspace.yaml` so pnpm's built-in runtime manager does not conflict with `vp env`.
- **VS Code setting:** Once `.oxlintrc.json` and `.oxfmtrc.json` are folded into `vite.config.ts`, delete the standalone dotfiles and add `"oxc.fmt.disableNestedConfig": true` to `.vscode/settings.json` so the Oxc extension reads from `vite.config.ts`.
- **CI action (`viteplus.dev/llms-full.txt`):** Use `voidzero-dev/setup-vp@<pinned-commit-sha>` (docs warn that the `@v1` tag is frozen and should not be used).

### 3.2 Switching `status.afonsojramos.me` from `nub` Back to `pnpm`

`afonsojramos.me` already uses `pnpm@12.21.0` (`package.json:56`) with no `nub` references.  
`status.afonsojramos.me` already commits `pnpm-lock.yaml`, so removing `nub` is a clean configuration and script swap across these exact files:

| File in `status`                          | Current `nub` Usage                                     | Replacement with `pnpm` + `vp`                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json:10-16`                      | `"devEngines": { "packageManager": { "name": "nub" } }` | Replace with `"packageManager": "pnpm@12.21.0"` (matching `afonsojramos.me`) and keep `"engines": { "node": ">=24.11.0" }` or `.node-version` |
| `mise.toml:3`                             | `"npm:@nubjs/nub" = "0.9.5"`                            | Remove (handled by `vp env` via `packageManager`)                                                                                             |
| `hk.pkl:10-20`                            | `nubx oxfmt`, `nubx oxlint`, `nub run typecheck`        | Replace with `vp staged` / `.vite-hooks/pre-commit`                                                                                           |
| `playwright.config.ts:20`                 | `command: "nub test/browser/start-server.ts"`           | `command: "node test/browser/start-server.ts"` (Node 24 executes `.ts` natively via type stripping; verified `start-server.ts` uses plain TS) |
| `test/browser/database.ts:6`              | `execFileSync("nubx", ["wrangler", ...])`               | `execFileSync("vp", ["exec", "wrangler", ...])` (or `"pnpm", ["exec", "wrangler", ...]`)                                                      |
| `test/browser/start-server.ts:3,7`        | `nubx wrangler`, `nubx vite`                            | `vp exec wrangler` and `vp preview` (or `pnpm exec`)                                                                                          |
| `.github/workflows/check.yml:30,50,62-75` | `nub ci`, `nubx playwright`, `nub run test:browser`     | `vp install --frozen-lockfile` (or `pnpm install --frozen-lockfile`), `vp exec playwright`, `vp run test:browser`                             |
| `AGENTS.md`, `CLAUDE.md`, `README.md`     | Document `nub` commands                                 | Update to `vp` / `pnpm` commands                                                                                                              |

### 3.3 Replacing `mise.toml` with `vp env` (1:1 Comparison)

`vp env` manages **only Node.js** (from `.node-version`, `.nvmrc`, `engines.node`, `devEngines.runtime`) and **package managers** (`pnpm`, `npm`, `yarn`, `bun` from `packageManager` / `devEngines.packageManager`). It does not provision arbitrary third-party binaries.

#### `afonsojramos.me/mise.toml` (Lines 1-5)

| Tool in `mise.toml` | Current Pin                                  | Replaced by `vite-plus`?           | Notes                                                                                  |
| ------------------- | -------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------- |
| `node`              | `"24"` (plus `.node-version`: `24.18.0`)     | **Yes (`vp env`)**                 | `24.18.0` satisfies `vite-plus@1.8.0` (`^24.11.0`) and `solid-js@2.0.4` (`>=22.12.0`). |
| `pnpm`              | `"12"` (plus `package.json`: `pnpm@12.21.0`) | **Yes (`vp env`)**                 | Add `runtimeOnFail: ignore` and `pmOnFail: ignore` to `pnpm-workspace.yaml`.           |
| `hk`                | `"2.6.0"`                                    | **Yes (`vp hooks` + `vp staged`)** | See Section 3.4.                                                                       |

**Verdict for `afonsojramos.me`:** **100% replaceable.** `mise.toml` can be deleted cleanly.

#### `status.afonsojramos.me/mise.toml` (Lines 1-23)

| Item in `mise.toml`                                     | Current Pin / Definition                       | Replaced by `vite-plus`?                                  | Gap / Mitigation                                                                 |
| ------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `node`                                                  | `"24.21.0"`                                    | **Yes (`vp env`)**                                        | Add `.node-version` with `24.21.0`.                                              |
| `"npm:@nubjs/nub"`                                      | `"0.9.5"`                                      | **Yes (`pnpm` via `vp env`)**                             | Replaced by `packageManager: "pnpm@12.21.0"`.                                    |
| `hk`                                                    | `"2.0.1"`                                      | **Yes (`vp hooks` + `vp staged`)**                        | Except the 3 workflow linters below.                                             |
| `[tasks.check]`, `[tasks.fix]`, `[tasks.install-hooks]` | `hk check --all`, `hk fix --all`, `hk install` | **Yes (`vp check`, `vp check --fix`, `vp hooks enable`)** | `vite.config.ts` `run.tasks` or `package.json` scripts can wrap combined checks. |
| `actionlint`                                            | `"1.7"`                                        | **NO (Gap)**                                              | External Go binary linting `.github/workflows/*.yml`.                            |
| `pinact`                                                | `"4.1"`                                        | **NO (Gap)**                                              | External Go binary verifying SHA-pinned GitHub Actions.                          |
| `zizmor`                                                | `"1.29"`                                       | **NO (Gap)**                                              | External Rust binary auditing GitHub Actions security.                           |

**Verdict for `status.afonsojramos.me`:** `mise.toml` can be deleted **only if** you choose how to handle `actionlint`, `pinact`, and `zizmor`:

- **Option 1 (Recommended if removing `mise.toml`):** Delete `mise.toml` and `hk.pkl`, and run `actionlint`, `pinact`, and `zizmor` in a dedicated CI job in `.github/workflows/check.yml` (using their official SHA-pinned GitHub Actions or release downloads) while keeping local hooks fast via `vp staged`. Also remove the `matchManagers: ["mise"]` block from `status/.github/renovate.json`.
- **Option 2:** Keep a minimal `mise.toml` solely for `actionlint`, `pinact`, and `zizmor` (removing `node`, `nub`, and `hk` from it).
- **Option 3:** Drop those three workflow linters locally and in CI (not recommended because `status` has SHA-pinned workflows and strict CI hygiene).

### 3.4 Replacing `hk.pkl` with `vp hooks` + `vp staged` (1:1 Comparison)

`vp hooks enable` sets `core.hooksPath` to `.vite-hooks/_` and dispatches version-controlled scripts in `.vite-hooks/` (such as `.vite-hooks/pre-commit` calling `vp staged`). `vp staged` reads `staged: { ... }` from `vite.config.ts` (backed by `lint-staged@17`, which automatically stashes unstaged changes in partially staged files, matching `hk.pkl`'s `stash = "git"`). Requires Node `>=22.22.1` or `>=24.11.0` and Git `>=2.32.0`.

#### `afonsojramos.me/hk.pkl` (Lines 1-42)

| `hk.pkl` Step | Current Command / Behavior                                                       | Vite+ Replacement                                                                                                                                                                 | Parity                                  |
| ------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `oxfmt`       | `pnpm exec oxfmt --check` / `--write`                                            | `staged: { "*": "vp check --fix" }` (runs Oxfmt + Oxlint + `tsrs`)                                                                                                                | **Full parity** (plus auto-runs `tsrs`) |
| `oxlint`      | `pnpm exec oxlint --deny-warnings`                                               | `lint: { options: { denyWarnings: true, typeAware: true, typeCheck: true } }` in `vite.config.ts`                                                                                 | **Full parity**                         |
| `typecheck`   | `pnpm exec astro sync && pnpm exec tsc --noEmit` (on `*.{astro,ts,tsx,mts,cts}`) | Keep `pnpm exec astro sync && pnpm exec tsc --noEmit` in `.vite-hooks/pre-commit` (or a `staged` function entry) for `.astro` files, while `tsrs` checks TS/TSX inside `vp check` | **Full parity**                         |

Also update `afonsojramos.me/docs/git-hooks.md` (currently documents `mise` + `hk`) to document `vp hooks enable` and `vp staged`.

#### `status.afonsojramos.me/hk.pkl` (Lines 1-74)

| `hk.pkl` Step                              | Current Command / Behavior             | Vite+ Replacement                                                                                                                                          | Parity / Gap                                                                                                      |
| ------------------------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `oxfmt`                                    | `nubx oxfmt`                           | `vp check --fix` via `staged`                                                                                                                              | **Full parity**                                                                                                   |
| `oxlint`                                   | `nubx oxlint`                          | `vp check --fix` via `staged` (migrate `.oxlintrc.json` into `vite.config.ts` `lint`)                                                                      | **Full parity**                                                                                                   |
| `typecheck`                                | `nub run typecheck` (4 tsconfigs)      | `tsrs` via `vp check` + verify all 4 tsconfigs are covered (keep `vp run typecheck` in `.vite-hooks/pre-commit` if `tsrs` only reads root `tsconfig.json`) | **Full parity (verify 4-tsconfig coverage)**                                                                      |
| `end-of-file-fixer`, `trailing-whitespace` | `hk` builtins across all tracked files | Oxfmt covers `.ts`, `.tsx`, `.js`, `.css`, `.json`, `.jsonc`, `.md`, `.yml`, `.html`, **not** `.sql` (`migrations/*.sql`) or `_headers`/plain text         | **Minor gap** (non-Oxfmt files like `.sql` need manual care or a 3-line check script in `.vite-hooks/pre-commit`) |
| `actionlint`, `pinact`, `zizmor`           | Run on `.github/workflows/*.yml`       | Not built into Vite+                                                                                                                                       | **Gap** (handle in CI job or keep optional local check if binaries exist on `PATH`)                               |

---

## 4. `afonsojramos.me` Migration Plan

### 4.1 Current Architecture & Complete SolidJS / Interactive Component Inventory

`afonsojramos.me` is an Astro `7.4.12` site deployed to Cloudflare Workers (`@astrojs/cloudflare@14.4.8`, `wrangler.toml`), using Tailwind CSS v4 (`@tailwindcss/vite`), Solid `1.9.19` via `@astrojs/solid-js@7.1.6`, `@kobalte/core@0.13.14` (via Solid-UI, `ui.config.json`), and `embla-carousel-solid@9.0.0-rc04` + `embla-carousel-autoplay@9.0.0-rc04`.

#### All Solid `.tsx` Files (7 files total, 4 Astro mount sites)

| Local File                                                                                                                                                                         | Mount Site & Directive                                                                                                                                                                                            | Solid 1.x APIs Used                                                                                                                    | Third-Party UI Deps Used                                                                              | Target Solid 2 + UI SDK Migration                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`src/components/LoginForm.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/LoginForm.tsx#L1-L162)                        | [`src/pages/login.astro:31`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/pages/login.astro#L31) (`client:load`)                                                      | `Component`, `createSignal`, `onMount` (line 20), `Show`, `let inputRef`, unused `let errorRef` (line 18)                              | None (raw `<input type="password">`, `<button>`)                                                      | Replace `onMount` with `onSettled`; remove unused `errorRef`. Optionally adopt `@ui-sdk/solid/{field,password-input,button}` for accessible `FieldError` association and `Button` `data-pending` double-submit protection.                                                                                                                                                                                                                                         |
| [`src/components/music/NowPlaying.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/music/NowPlaying.tsx#L1-L214)          | [`src/pages/music.astro:16`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/pages/music.astro#L16) (`client:only="solid-js"`)                                           | `JSX` from `solid-js` (line 2), **`createResource` x2** (lines 76, 84), `Show`                                                         | None                                                                                                  | Move `JSX` import to `@solidjs/web`. Replace both `createResource` calls with async `createMemo` wrapped in separate `<Loading fallback={...}>` and `<Errored fallback={...}>` boundaries so now-playing and top-tracks settle independently.                                                                                                                                                                                                                      |
| [`src/components/music/YearHeading.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/music/YearHeading.tsx#L1-L82)         | [`src/pages/music.astro:48`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/pages/music.astro#L48) (`client:only="solid-js"`)                                           | `Component`, `createSignal`, `For`, `Show`, **`Portal` from `solid-js/web`** (lines 2, 35)                                             | `ui/Button.tsx`, `ui/Popover.tsx` (Kobalte `getAnchorRect`, `gutter={0}`, `shift={0}`)                | Replace manual `<Portal>` dimmed backdrop + centered Kobalte `Popover` with either `@ui-sdk/solid/dialog` (`Dialog`, `DialogTrigger`, `DialogBackdrop`, `DialogContent`, `DialogTitle`, `DialogClose`, which matches its centered-modal-with-backdrop UX) **or** `@ui-sdk/solid/popover` (`presentation="auto"` for popover on desktop + swipeable sheet on mobile). Eliminates `<Portal>` completely and enables SSR (`client:visible` instead of `client:only`). |
| [`src/components/music/ConcertCarousel.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/music/ConcertCarousel.tsx#L1-L97) | [`src/components/music/ConcertCarousel.astro:26`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/music/ConcertCarousel.astro#L26) (`client:only="solid-js"`) | `For`                                                                                                                                  | `embla-carousel-autoplay`, `ui/Carousel.tsx`                                                          | Replace Embla + `Autoplay({ delay: 5000 })` with `<Carousel aria-label="Concerts" loop defaultPlaying interval={5000}>` from `@ui-sdk/solid/carousel` (`CarouselViewport`, `CarouselContent`, `CarouselItem`, `CarouselPrevious`, `CarouselNext`, plus optional `CarouselPlayToggle` for WAI-ARIA compliance). Can switch mount directive from `client:only="solid-js"` to `client:visible` so slides render in SSR HTML and scroll natively before JS loads.      |
| [`src/components/ui/Button.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/ui/Button.tsx#L1-L59)                         | Imported by `YearHeading.tsx`, `Carousel.tsx`                                                                                                                                                                     | `splitProps`, `JSX`, `ValidComponent` from `solid-js`                                                                                  | `@kobalte/core/button`, `cva`, `cn`                                                                   | Replace `@kobalte/core/button` with `@ui-sdk/solid/button` (`Button`), `splitProps` with `omit` from `solid-js`, `JSX` from `@solidjs/web`, and replace `PolymorphicProps`/`as` with UI SDK's `render` prop.                                                                                                                                                                                                                                                       |
| [`src/components/ui/Popover.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/ui/Popover.tsx#L1-L40)                       | Imported by `YearHeading.tsx`                                                                                                                                                                                     | `splitProps`, `Component`, `ValidComponent`                                                                                            | `@kobalte/core/popover` (`--kb-popover-content-transform-origin`, `data-[expanded]`, `data-[closed]`) | Replace with thin styled wrapper around `@ui-sdk/solid/popover` (`Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverClose`) or delete if `YearHeading.tsx` switches to `Dialog`. Drop `PopoverPrimitive.Portal`; swap Kobalte CSS tokens to `origin-(--transform-origin)` and `data-starting-style:` / `data-ending-style:`.                                                                                                                   |
| [`src/components/ui/Carousel.tsx`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/ui/Carousel.tsx#L1-L268)                    | Imported by `ConcertCarousel.tsx`                                                                                                                                                                                 | `createContext`, `Context.Provider`, `createEffect` (1-arg, lines 129, 138), `mergeProps`, `splitProps`, `ComponentProps`, `VoidProps` | `embla-carousel-solid`                                                                                | **Delete 268 lines of Embla boilerplate** and replace with a thin styled wrapper around `@ui-sdk/solid/carousel` (or style parts directly in `ConcertCarousel.tsx`).                                                                                                                                                                                                                                                                                               |

#### Interactive Astro Components (Zero-Framework Inline JS / Pure CSS)

These components currently ship **zero SolidJS** on static pages (`/`, `/blog/*`, `/work`, `/projects/*`):

| Local File                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Current Implementation                                                                                                                                    | UI SDK Alternative                                                               | Recommendation                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`src/components/Shortcuts.astro`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/Shortcuts.astro#L1-L140) + [`src/components/Head.astro:111-219`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/Head.astro#L111-L219)                                                                                                                            | Native `<dialog id="shortcuts">` + inline `keydown` listener (`t`, `?`, `h`, `b`, `m`, `c`, `←`/`→`) + `document.startViewTransition` diagonal theme wipe | `@ui-sdk/solid/dialog` + `@ui-sdk/core/shortcuts` + `@ui-sdk/solid/preferences`  | **Keep as Astro inline JS by default.** Converting them to a Solid island in `PageLayout.astro` would add Solid runtime hydration to every blog post and static page for minimal UX gain. Only convert if you want identical UI SDK components shared across both sites. |
| [`src/components/hover-card/HoverCard.astro`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/hover-card/HoverCard.astro#L1-L130) + [`HoverLink.astro`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/hover-card/HoverLink.astro#L1-L55)                                                                                                           | Pure CSS `group-hover/hovercard` popup card (`aria-hidden="true"`, fixed placement, no keyboard focus trigger, no viewport collision flipping)            | `@ui-sdk/solid/hover-card` (`HoverCard`, `HoverCardTrigger`, `HoverCardContent`) | **Optional upgrade (explicit trade-off):** Migrating fixes viewport clipping and adds keyboard focus + Escape dismissal, at the cost of hydrating a Solid island on `/` (which currently ships zero Solid JS).                                                           |
| [`src/components/BackToTop.astro`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/BackToTop.astro#L1-L40), [`SubscribeToRss.astro`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/SubscribeToRss.astro), [`ViewCount.astro`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/components/ViewCount.astro) | Tiny inline DOM scripts / native buttons                                                                                                                  | Not needed                                                                       | **Keep as Astro components.** UI SDK's Button docs explicitly advise keeping native `<button>` for plain click actions.                                                                                                                                                  |

### 4.2 Config, CSS, and Dependency Changes in `afonsojramos.me`

1. **Dependencies (`package.json`):**
   - **Upgrade:** `astro` -> `^7.4.14` (once PR `#18783` publishes), `@astrojs/solid-js` -> `^8.0.0`, `solid-js` -> `^2.0.4`.
   - **Add:** `@solidjs/web@^2.0.4`, `@ui-sdk/solid@^0.1.0-beta.17`, `@ui-sdk/core@^0.1.0-beta.17`, `vite-plus@^1.8.0` (devDep, plus `vite` override via `vp migrate`).
   - **Remove:** `@kobalte/core`, `embla-carousel-solid`, `embla-carousel-autoplay`, `oxlint`, `oxfmt` (bundled by `vite-plus`), and `ui.config.json` (Solid-UI CLI artifact). Optionally remove `class-variance-authority` if `ui/Button.tsx` is simplified.
2. **TypeScript (`tsconfig.json:9`):**
   - Change `"jsxImportSource": "solid-js"` to `"jsxImportSource": "@solidjs/web"`.
3. **Global CSS (`src/styles/global.css`):**
   - Insert `@layer ui-sdk;` on line 1, **above** `@import "tailwindcss";`.
   - Delete stale Kobalte selectors and animations: `[data-kb-theme="dark"]` ([`src/styles/global.css:5`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/styles/global.css#L5), [`line 549`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/styles/global.css#L549)) and unused `--kb-accordion-content-height` keyframes ([`lines 586-605`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/src/styles/global.css#L586-L605)).
4. **Astro + Vite+ Coexistence (`astro.config.ts` and new `vite.config.ts`):**
   - `afonsojramos.me` currently has **no `vite.config.ts`**; Astro owns the Vite server/build via [`astro.config.ts`](file:///Users/afonsoramos/.t3/worktrees/afonsojramos.me/t3-8a899ac0-4494657715046da4/astro.config.ts#L1-L55).
   - Add `optimizeDeps: { exclude: ["@ui-sdk/core"] }` inside `astro.config.ts` under `vite.optimizeDeps` (and `vite.environments.client.optimizeDeps` for Vite 8 Environment API safety).
   - Create a tooling-only `vite.config.ts` exporting `defineConfig({ lint: { ... }, fmt: { ... }, staged: { ... } })` (absorbing `.oxlintrc.json` and `.oxfmtrc.json`, which are then deleted). `vp check`, `vp fmt`, `vp lint`, and `vp staged` read `vite.config.ts` statically without invoking Astro.
   - Per Vite+ docs (`viteplus.dev/llms-full.txt`), built-in `vp dev` / `vp build` do **not** run `package.json`'s `astro dev` / `astro build` scripts; invoke `vp run dev` and `vp run build` instead.
   - **[Needs runtime verification]:** `vp migrate` overrides `vite` to `@voidzero-dev/vite-plus-core@8.3.8001` (matching Astro `7.4.12`/`7.4.13`'s `vite: ^8.3.8`). Verify `vp run build` (`astro build` + `@astrojs/cloudflare` + `@tailwindcss/vite`) and `vp run dev` work cleanly under that override in a branch.
   - **Unit tests (`test/private-response.test.ts`, `test/rss-subscribers.test.ts`):** Both currently use `node:test` with zero Vite dependencies and have no `package.json` script. They can stay on `node --test` or optionally migrate to `vp test` (Vitest 5).

### 4.3 Specific Risks for `afonsojramos.me`

1. **Upstream publish timing:** Cannot start the Solid 2 + UI SDK phase on npm until `withastro/astro#18783` publishes `@astrojs/solid-js@8.0.0` (though the Vite+ toolchain consolidation phase can happen immediately on Solid 1.9).
2. **`NowPlaying.tsx` independent loading states:** Today `nowPlaying` and `topTracks` use two independent `createResource` calls so one section can show data while the other shows its skeleton. When migrating to Solid 2 async `createMemo`, place each async read inside its **own** `<Loading>` + `<Errored>` boundary so a slow `/api/top-tracks` call does not block `/api/now-playing`.
3. **Astro `client:only` -> `client:visible`:** Converting `ConcertCarousel` and `YearHeading` away from `client:only="solid-js"` enables SSR and improves LCP/CLS on `/music`, but verify against `withastro/astro#18810` that delayed islands hydrate reliably with `@astrojs/solid-js@8.0.0`.

---

## 5. `status.afonsojramos.me` Migration Plan

### 5.1 Current Architecture & Complete File Inventory

`status.afonsojramos.me` (`/Users/afonsoramos/dev/github/status`) is a Cloudflare Worker (`wrangler.jsonc`, D1 database `DB`, cron `* * * * *`) built with Vite `8.3.1` + `@cloudflare/vite-plugin@1.62.2` (`vite.config.ts` configures two Vite environments: `client` emitting `dist/client/client.js`, and the Worker entry `src/index.ts`), Elysia `1.4.30` (`{ aot: false }`), and `@kitajs/html@4.2.13` for synchronous JSX-to-HTML rendering.

#### Server & UI Files

| File (`status/`)                                                                    | Current Responsibility                                                                                                                                                                                                                           | Migration Plan                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.ts` (lines 1-44)                                                         | Elysia app (`GET /`, `/status.html`, `/status.json`, `/healthz`) + `scheduled()` cron handler. Line 18 strips internal `past` counters from `/status.json`, leaving the full public `Snapshot` (`components`, `days`, `generatedAt`, `summary`). | **Keep Elysia + `scheduled()` intact.** Render `/` via Solid 2 `renderToString` + `generateHydrationScript()` + `<script id="initial-snapshot" type="application/json">`. Poll `/status.json` directly from the client (it already contains all public snapshot data including 90-day `days` arrays). Optionally keep `/status.html` returning `renderToString(() => <StatusContent ... />)` for compatibility with `test/index.test.ts:81`. |
| `src/http.ts` (lines 1-60)                                                          | Strict CSP headers (`script-src 'self' 'sha256-...'`, `style-src 'unsafe-inline'`), `caches.default` 30-second edge caching with `waitUntil`                                                                                                     | Add the static SHA-256 hash of Solid 2's `generateHydrationScript()` alongside `THEME_BOOTSTRAP_HASH` in `SECURITY_HEADERS`. Preserves 30-second edge caching with zero per-request nonces.                                                                                                                                                                                                                                                  |
| `src/ui/page.tsx` (lines 1-95)                                                      | Full HTML document (`<!doctype html>`, inline CSS, `THEME_BOOTSTRAP` inline script, `<Header>`, `<main>`, `<Footer>`, `<script type="module" src="/client.js">`)                                                                                 | Render outer HTML shell + `<head>` (with `@layer ui-sdk;` prepended to `styles.css`, `THEME_BOOTSTRAP`, and `generateHydrationScript()`), mount Solid 2 `<StatusApp />` via `renderToString`, and embed initial snapshot JSON safely (`</script>` escaped as `\u003c/script>`).                                                                                                                                                              |
| `src/ui/status-content.tsx`, `summary.tsx`, `component-row.tsx`, `history-bars.tsx` | Pure `@kitajs/html` sync components rendering current status, 17 components x 90 daily uptime bars (1,530 bars), and CSS hover `.card` tooltips + `<template id="stale-summary">`                                                                | Convert to Solid 2 components (`@solidjs/web`). Replace `<template id="stale-summary">` with reactive signal `isStale()`. Use `<For each={components()} keyed={(c) => c.key}>` and `<For each={c().days} keyed={(d) => d.date}>` so 30-second polling updates DOM in place natively. Adopt `@ui-sdk/solid/tooltip` Shared Tooltip (`createTooltipController<DayTooltipPayload>()`) for the 90-day bars (see trade-off in Section 5.3).       |
| `src/ui/header.tsx`, `footer.tsx`                                                   | Header brand scramble target, theme toggle buttons (`light`/`dark`/`system`), shortcuts `<dialog id="shortcuts">`, back-to-top button                                                                                                            | Convert to Solid 2. Replace `<dialog id="shortcuts">` with `@ui-sdk/solid/dialog` (`Dialog`, `DialogTrigger`, `DialogBackdrop`, `DialogContent`, `DialogTitle`, `DialogClose`). Wire shortcuts (`?`, `t`, `h`, `b`, `m`, `c`) via `@ui-sdk/core/shortcuts` (`registerShortcut`).                                                                                                                                                             |
| `src/ui/bootstrap.ts`                                                               | Pre-paint inline theme script (`THEME_BOOTSTRAP`) + precomputed SHA-256 CSP hash (`THEME_BOOTSTRAP_HASH`)                                                                                                                                        | **Keep** (or generate hash from `@ui-sdk/core`'s `preferencesScript`). Keeping the existing 12-line script preserves exact `localStorage` fallback when storage is blocked (`test/browser/status.spec.ts:55-68`) and the diagonal View Transition theme wipe (`src/client/theme.ts`).                                                                                                                                                        |
| `src/styles.css`                                                                    | Hand-crafted design system CSS (no Tailwind), `@media (prefers-color-scheme: dark)` + `[data-theme="dark"]`                                                                                                                                      | Prepend `@layer ui-sdk;` at line 1. Remove `.bar.start .card`, `.bar.end .card`, `.bar.narrow-start .card` edge-collision hacks if moving bar cards to UI SDK Shared Tooltip. Add `[data-slot="dialog-*"]` and `[data-slot="tooltip-content"]` styles using `data-starting-style` / `data-ending-style`.                                                                                                                                     |

#### Client JS Files (`status/src/client/`)

| File (`status/src/client/`)       | Current Responsibility                                                                                                                                                                 | Migration Plan                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.ts` (lines 1-5)            | Calls `initializeChrome(initializeTheme())` and `startStatusUpdates()`                                                                                                                 | Replace with Solid 2 `hydrate(() => <StatusApp initialSnapshot={...} initialNow={...} />, root)` (reading `#initial-snapshot` JSON).                                                                                                                                                                                                                                        |
| `status-updates.ts` (lines 1-140) | Fetches `/status.html` every 30s, parses HTML via `DOMParser`, custom DOM morpher `reconcile()` preserving focus/hover/scroll, plus 5-minute staleness timer swapping `#stale-summary` | **Delete custom DOM reconciler.** Replace with a ~35-line Solid 2 polling helper in `onSettled` that fetches `/status.json` every 30s (pausing on `document.hidden`), reconciles into a Solid 2 store (`reconcile()` from `solid-js`) or signal, and runs a staleness timer. Solid's keyed `<For>` preserves DOM identity, focus, hover, and scroll position automatically. |
| `chrome.ts` (lines 1-85)          | Shortcuts `<dialog>` toggle + keyboard shortcuts (`?`, `t`, `h`, `b`, `m`, `c`), back-to-top visibility on scroll, brand text scramble                                                 | Replace dialog + shortcuts with `@ui-sdk/solid/dialog` + `registerShortcut` from `@ui-sdk/core/shortcuts`. Keep back-to-top scroll listener and brand scramble as small Solid `onSettled` effects.                                                                                                                                                                          |
| `theme.ts` (lines 1-95)           | Light/dark/system state, `localStorage`, `matchMedia`, `document.startViewTransition` diagonal clip-path animation                                                                     | Wrap in a Solid signal/preference (or `@ui-sdk/core` `createColorScheme`) while keeping the `startViewTransition` clip-path animation and guarded `localStorage` access.                                                                                                                                                                                                    |

### 5.2 Architecture Options Comparison

| Criterion                                                 | **Option A (Recommended): Keep Elysia + Cloudflare Worker + `@solidjs/vite-plugin` (`ssr: true`, transform-only)**                                                                     | Option B: `@solidjs/vite-plugin` Start mode (`start: true, ssr: true`) + `@cloudflare/vite-plugin` (drop Elysia)                                                | Option C: `@solidjs/start` (SolidStart)                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Solid 2.0 support today**                               | **Yes** (`@solidjs/vite-plugin@3.0.1` + `solid-js@2.0.4` + `@solidjs/web@2.0.4`)                                                                                                       | **Yes** (`@solidjs/vite-plugin@3.0.1` documents Cloudflare deployment contract)                                                                                 | **No / Disqualified** (`@solidjs/start@2.2.3` still peers on `solid-js@^1.9.15` and `vite-plugin-solid@^2.11.13`) |
| **Cloudflare `scheduled()` cron + D1 + `caches.default`** | **Zero friction** (existing `src/index.ts` and `src/http.ts` stay intact)                                                                                                              | Awkward: Start mode owns the `{ fetch }` entry and routing; requires custom adapter wrapper for `scheduled()`, `/healthz`, `/status.json`, and `caches.default` | N/A                                                                                                               |
| **Strict SHA-256 CSP + 30s edge caching**                 | **Clean & deterministic:** `renderToString` is 100% synchronous (data already loaded from D1), emitting only static `generateHydrationScript()` whose SHA-256 is computed once at boot | Harder: streaming SSR emits dynamic inline hydration chunks requiring per-request nonces, which breaks shared `caches.default` caching                          | N/A                                                                                                               |
| **Zero-JS Playwright guarantee**                          | **Guaranteed** (`renderToString` outputs complete semantic HTML + inline CSS)                                                                                                          | Supported, more routing overhead for a 1-page site                                                                                                              | N/A                                                                                                               |
| **Migration blast radius**                                | Low-to-moderate: touches `src/ui/*`, `src/client/*`, `vite.config.ts`, `tsconfig*.json`                                                                                                | High: rewrites routing, Worker entry, caching, and API tests                                                                                                    | Blocked                                                                                                           |

**Recommendation: Choose Option A.**

### 5.3 Deep Technical Details for Option A

#### 1. Vite 8 + Vite+ + `@cloudflare/vite-plugin` + `@solidjs/vite-plugin` Wiring

In `status/vite.config.ts`, the current setup already defines separate `client` and Worker environments (`@cloudflare/vite-plugin` builds the Worker SSR environment, and `environments.client` builds `dist/client/client.js`). With `@solidjs/vite-plugin@3.0.1`:

- Register `solid({ ssr: true })` alongside `cloudflare()` (without `start: true`, so `@solidjs/vite-plugin` acts purely as the Solid 2 Oxc JSX compiler for both `ssr` and `client` Vite environments).
- Add `optimizeDeps: { exclude: ["@ui-sdk/core"] }` (both top-level and under `environments.client.optimizeDeps`) per UI SDK's mandatory setup rule.
- Configure Vite+ `lint`, `fmt`, `staged`, and `test` blocks directly in `vite.config.ts` (absorbing `.oxlintrc.json`, `.oxfmtrc.json`, and `vitest.config.ts`).
- **[Needs runtime verification]:** Verify in a branch that `@solidjs/vite-plugin@3.0.1` properly detects Vite 8's Cloudflare Worker environment as SSR (`ssr: true` transform generating `ssr()` template strings) while compiling `environments.client` as DOM hydration code, and that `@ui-sdk/solid`'s `"solid"` export condition (`./dist/solid/*.jsx`) is resolved and compiled in both environments.

#### 2. CSP + Edge Caching + Synchronous Solid 2 SSR (Critical Insight)

`status` enforces `script-src 'self' 'sha256-...'` (`src/http.ts:5`) with **no `'unsafe-inline'`** and caches `/` in `caches.default` for 30 seconds (`src/http.ts:18-30`). Playwright (`test/browser/status.spec.ts:16-33`) strictly asserts that `'unsafe-inline'` and `'unsafe-eval'` never appear in `script-src` and zero CSP violations occur.

How to preserve BOTH strict SHA-256 CSP and 30-second shared edge caching with Solid 2 hydration:

1. **Use synchronous `renderToString` (not streaming):** Because `loadSnapshot(env.DB)` already resolves before rendering, `<StatusApp snapshot={snapshot} now={now} />` has zero async boundaries. Solid 2 emits **no dynamic inline streaming scripts**.
2. **Hash `generateHydrationScript()` statically at module load:** Call `generateHydrationScript()` (from `@solidjs/web`) with fixed options, extract its inner JS body, and compute its SHA-256 digest once at module startup (the exact same pattern `src/ui/bootstrap.ts` already uses for `THEME_BOOTSTRAP_HASH`). Include both hashes in `SECURITY_HEADERS["content-security-policy"]`. **[Needs runtime verification]:** Inspect the exact output of `generateHydrationScript()` in `@solidjs/web@2.0.4` to confirm it is byte-for-byte deterministic across requests.
3. **Pass initial snapshot via non-executable JSON script tag:** Embed `<script id="initial-snapshot" type="application/json">{escapeJsonForHtml(JSON.stringify({ snapshot, now }))}</script>` (escaping `<`, `>`, `&`, `\u2028`, `\u2029`). Because `type="application/json"` is a data block and not executable JavaScript, CSP `script-src` does **not** block it and it requires no hash or nonce.
4. **Poll `/status.json` for live updates:** Verified at `status/src/index.ts:17-19`: `/status.json` strips only internal `past` counters (`const { past: _past, ...body } = snapshot ?? {}`) and returns the full public snapshot (including every component's 90-day `days` array and `generatedAt`), edge-cached for 30 seconds.

#### 3. 90-Day History Bar Tooltips: CSS `.card` vs UI SDK Shared Tooltip

`status` renders 17 components x 90 days = **1,530 interactive bars**.

- **With `@ui-sdk/solid/tooltip` Shared Tooltip (`createTooltipController<DayTooltipPayload>()`):**
  - Renders **1** Top Layer `<TooltipContent>` instead of **1,530** hidden `.card` DOM subtrees (dramatically smaller HTML payload and DOM node count).
  - Automatic viewport collision flipping eliminates the `.start`, `.end`, and `.narrow-start` CSS positioning heuristics and guarantees tooltips stay inside 320px/390px viewports.
  - Supports `toggleable` for mobile touch tap-to-inspect.
  - **Trade-offs to note:**
    1. When JavaScript is disabled, hovering a bar will not open the JS Tooltip. (Existing no-JS Playwright test in `test/browser/status.spec.ts:285-294` checks `#current-summary h1`, `.component` count, and dark background, not bar tooltips, so it continues to pass; each bar button still retains its full `aria-label` with date and status.)
    2. Existing Playwright tests (`test/browser/status.spec.ts`) locate `bar.locator(".card")`; those assertions will need to update to assert on `[data-slot="tooltip-content"]` when hovering/focusing a bar.

#### 4. TypeScript & Dependency Changes in `status`

- **Remove:** `@kitajs/html`, `src/jsx.d.ts` (Kitajs-specific `HtmlMetaTag` augmentation), `oxlint`, `oxfmt`, standalone `vite`, standalone `vitest`, `nub` references.
- **Add:** `solid-js@^2.0.4`, `@solidjs/web@^2.0.4`, `@solidjs/vite-plugin@^3.0.1`, `@ui-sdk/solid@^0.1.0-beta.17`, `@ui-sdk/core@^0.1.0-beta.17`, `vite-plus@^1.8.0`.
- **Upgrade:** `@cloudflare/vite-plugin` (`1.62.2` -> `^1.70.2`), `@cloudflare/vitest-plugin` (`1.3.3` -> `^1.9.2`), `wrangler` (`^4.168.0` peer dep required by `@cloudflare/vite-plugin@1.70.2`).
- **Tsconfig (`tsconfig.json`, `tsconfig.client.json`, `test/tsconfig.json`):** Switch `"jsx": "react-jsx"` / `"jsxImportSource": "@kitajs/html"` to `"jsx": "preserve"` and `"jsxImportSource": "@solidjs/web"`.

#### 5. Test Suite Migration (`Vitest 5` + `@cloudflare/vitest-plugin@1.9.2` + Playwright)

- **Worker unit/integration tests (`test/*.test.ts`, 6 files):**
  - Fold `vitest.config.ts` into `vite.config.ts` under `test: { ... }` (per `viteplus.dev/guide/migrate`).
  - Review Vitest 5 migration guide (`viteplus.dev/guide/vitest-v5` and `vitest.dev/guide/migration/`) for any removed v4 defaults.
  - **Critical test during Phase 1:** Run all 6 Worker test files together under `vp test` to check whether [`cloudflare/workers-sdk#16331`](https://github.com/cloudflare/workers-sdk/issues/16331) hits `test/apply-migrations.ts` (which imports `applyD1Migrations` from `cloudflare:test` inside `setupFiles`). If hit, apply migrations via a shared `beforeAll` helper in each test file instead of a Vitest setup file until Cloudflare patches `#16331`.
  - Update `test/page.test.ts` and `test/index.test.ts` if SSR markup attributes (`data-hk` hydration keys, `data-slot`, shared tooltip DOM) or `/status.html` expectations change.
- **Playwright E2E tests (`test/browser/status.spec.ts`):**
  - Keep every behavioral guarantee: strict CSP (zero violations, no `unsafe-inline`/`unsafe-eval` scripts), theme toggle + persistence + blocked `localStorage`, shortcuts dialog (`?`, `Escape`, click outside), 320px/390px/1100px tooltip bounds, 30s live updates preserving focus/hover/scroll/UTC rollover, offline/stale recovery, and `javaScriptEnabled: false` rendering + dark mode.
  - Update selectors where markup intentionally improves (for example, `[data-slot="dialog-content"]` for the shortcuts dialog and `[data-slot="tooltip-content"]` if adopting Shared Tooltip, plus intercepting `/status.json` instead of `/status.html` in live-update tests).

---

## 6. Recommended Execution Order & Open Questions

### 6.1 Phased Rollout Plan

Because `afonsojramos.me`'s Solid 2 upgrade is waiting on `withastro/astro#18783`, executing in four small, independently verifiable PRs minimizes risk and delivers value immediately:

1. **Phase 1 (`status.afonsojramos.me` PR 1): Vite+ Toolchain Consolidation (`vite-plus@1.8.0`, `nub` -> `pnpm`, `vp hooks`, Vitest 5)**
   - Run `vp migrate`, switch `nub` -> `pnpm`, upgrade `@cloudflare/vite-plugin@1.70.2` and `@cloudflare/vitest-plugin@1.9.2`, verify `vp check` (with `tsrs` across all 4 tsconfigs), `vp test` (testing `#16331`), `vp build`, Playwright suite, and CI (`voidzero-dev/setup-vp`).
   - Resolves all toolchain and Cloudflare Vitest 5 unknowns before touching any UI code.
2. **Phase 2 (`status.afonsojramos.me` PR 2): SolidJS 2.0 + UI SDK Migration (Option A)**
   - Install `solid-js@^2.0.4`, `@solidjs/web@^2.0.4`, `@solidjs/vite-plugin@^3.0.1`, `@ui-sdk/solid`, `@ui-sdk/core`.
   - Migrate `src/ui/*` and `src/client/*`, add static SHA-256 hash for `generateHydrationScript()`, replace `status-updates.ts` DOM morpher with Solid 2 reactive polling, adopt UI SDK `Dialog`, `Shortcuts`, and (if approved) Shared `Tooltip`.
   - Verify all Worker tests and Playwright suites (Chromium, WebKit, Mobile Safari, no-JS, CSP).
3. **Phase 3 (`afonsojramos.me` PR 1): Vite+ Toolchain Consolidation (`vite-plus@1.8.0`, remove `mise.toml` & `hk.pkl`)**
   - Can run in parallel with Phases 1 and 2 (no dependency on `@astrojs/solid-js@8.0.0`).
   - Add tooling `vite.config.ts` (`lint` with `tsrs`, `fmt`, `staged`), configure `.vite-hooks/pre-commit`, delete `mise.toml`, `hk.pkl`, `.oxlintrc.json`, `.oxfmtrc.json`, update `pnpm-workspace.yaml`, `.vscode/settings.json`, and `docs/git-hooks.md`.
   - Verify `vp check`, `vp run build` (`astro build`), and `astro sync && tsc --noEmit`.
4. **Phase 4 (`afonsojramos.me` PR 2): SolidJS 2.0 + UI SDK Migration (once `withastro/astro#18783` publishes)**
   - Upgrade `astro@^7.4.14`, `@astrojs/solid-js@^8.0.0`, `solid-js@^2.0.4`, add `@solidjs/web`, `@ui-sdk/solid`, `@ui-sdk/core`; remove `@kobalte/core`, `embla-carousel-solid`, `embla-carousel-autoplay`, and `ui.config.json`.
   - Update `tsconfig.json`, `astro.config.ts` (`optimizeDeps.exclude`), `src/styles/global.css` (`@layer ui-sdk;`, remove Kobalte leftovers), and migrate all 7 `.tsx` files (`ConcertCarousel`, `YearHeading`, `NowPlaying`, `LoginForm`, `ui/*`).
   - Verify in a real browser across `/`, `/music` (carousel autoplay/drag/loop, year dialog/sheet, now-playing/top-tracks loading), and `/login`.

### 6.2 Open Questions for the User

Before implementation begins, five design decisions need your input:

1. **`status.afonsojramos.me` GitHub Actions linters (`actionlint`, `pinact`, `zizmor`):** When removing `mise.toml` and `hk.pkl`, do you prefer moving those three workflow linters to a CI-only job in `.github/workflows/check.yml`, keeping a stripped-down `mise.toml` solely for them, or dropping them?
2. **`status.afonsojramos.me` 90-day bar tooltips:** Should we migrate the 1,530 daily bar hover cards to `@ui-sdk/solid/tooltip`'s Shared Tooltip (1 Top Layer element, automatic viewport collision flipping, optional touch tap-to-inspect, no hover cards when JS is disabled), or keep pure CSS `.bar:hover .card` so hover cards still work with JS disabled?
3. **`afonsojramos.me` `YearHeading.tsx` UX:** Today it mimics a centered modal dialog with a dimmed `<Portal>` backdrop using Kobalte Popover. Should we migrate it to `@ui-sdk/solid/dialog` (semantic modal + backdrop) or `@ui-sdk/solid/popover` with `presentation="auto"` (anchored popover on desktop, swipeable sheet on mobile)?
4. **`afonsojramos.me` zero-JS Astro components (`HoverCard.astro`, `Shortcuts.astro`):** Should we keep them as zero-JS/inline-JS Astro components to preserve zero Solid hydration on `/` and blog posts, or migrate `HoverCard.astro` to `@ui-sdk/solid/hover-card` (gaining keyboard focus and viewport flipping at the cost of hydrating Solid on `/`)?
5. **UI SDK beta tolerance:** Both `@ui-sdk/core` and `@ui-sdk/solid` are at `0.1.0-beta.17` (Vercel Public Beta Terms). Are you comfortable pinning/adopting `0.1.0-beta.17` now (and adjusting `status/.github/renovate.json`'s 7-day `minimumReleaseAge` if desired for `@ui-sdk/*`)?

---

## 7. Primary-Source References

### UI SDK (`vercel-labs/ui`)

- Official site & docs index: https://ui-sdk.dev/llms.txt
- Solid adapter docs index (incl. CSP & SSR): https://ui-sdk.dev/docs/solid/llms.txt
- Official Solid setup prompt: https://github.com/vercel-labs/ui/blob/main/apps/docs/content/shared/setup-prompt/solid.mdx
- Official `ui-sdk` agent skill: https://github.com/vercel-labs/ui/blob/main/packages/core/skills/ui-sdk/SKILL.md
- Component docs:
  - https://ui-sdk.dev/docs/solid/components/carousel.md
  - https://ui-sdk.dev/docs/solid/components/popover.md
  - https://ui-sdk.dev/docs/solid/components/dialog.md
  - https://ui-sdk.dev/docs/solid/components/hover-card.md
  - https://ui-sdk.dev/docs/solid/components/tooltip.md
  - https://ui-sdk.dev/docs/solid/components/button.md
  - https://ui-sdk.dev/docs/solid/components/preferences.md
- npm packages: https://www.npmjs.com/package/@ui-sdk/core , https://www.npmjs.com/package/@ui-sdk/solid

### SolidJS 2.0 & Vite Plugin

- Solid 2.0 migration guide: https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/MIGRATION.md
- Solid 2.0 documentation README (runtime support): https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/README.md
- Solid 2.0 cheatsheet: https://github.com/solidjs/solid/blob/main/packages/solid/CHEATSHEET.md
- `@solidjs/vite-plugin` 3.0 README: https://github.com/solidjs/vite-plugin-solid/blob/main/README.md
- npm packages: https://www.npmjs.com/package/solid-js , https://www.npmjs.com/package/@solidjs/web , https://www.npmjs.com/package/@solidjs/vite-plugin , https://www.npmjs.com/package/@solidjs/start

### Astro & Solid 2 Integration

- Solid 2.0 Astro integration PR (`@astrojs/solid-js@8.0.0`): https://github.com/withastro/astro/pull/17891
- Pending Changesets release PR (`@astrojs/solid-js@8.0.0`, `@astrojs/solid-js-renderer@0.2.0`, `astro@7.4.14`): https://github.com/withastro/astro/pull/18783
- Delayed island hydration issue/PR to monitor: https://github.com/withastro/astro/issues/18810 , https://github.com/withastro/astro/pull/18849
- npm packages: https://www.npmjs.com/package/astro , https://www.npmjs.com/package/@astrojs/solid-js , https://www.npmjs.com/package/@astrojs/solid-js-renderer

### Vite+ (`vite-plus`), `tsrs`, and Vitest 5

- Vite+ complete docs: https://viteplus.dev/llms-full.txt
- Vite+ migration guide & rules: https://viteplus.dev/guide/migrate , https://viteplus.dev/guide/migrate-rules
- Vite+ Vitest v5 guide: https://viteplus.dev/guide/vitest-v5
- `tsrs` repository & pnpm trustPolicy issue: https://github.com/oxc-project/tsrs , https://github.com/oxc-project/tsrs/issues/945
- npm package: https://www.npmjs.com/package/vite-plus

### Cloudflare Workers Vite / Vitest Plugins

- npm packages: https://www.npmjs.com/package/@cloudflare/vite-plugin , https://www.npmjs.com/package/@cloudflare/vitest-plugin
- Open Vitest 5 / plugin issues:
  - https://github.com/cloudflare/workers-sdk/issues/16331
  - https://github.com/cloudflare/workers-sdk/issues/16715
  - https://github.com/cloudflare/workers-sdk/issues/16272
  - https://github.com/cloudflare/workers-sdk/issues/17165
