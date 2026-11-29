# AGENTS.md

## Source layout

- `src/components/`: Astro components, grouped in feature folders (for example `music/`, `entries/`) when a feature has several.
- Solid islands go next to the Astro component that hosts them (`music/ConcertCarousel.tsx` beside `music/ConcertCarousel.astro`). An island that a page hosts directly goes in `src/components/` or its feature folder (`LoginForm.tsx`, `music/NowPlaying.tsx`).
- `src/components/ui/`: shared Solid primitives built on UI SDK. `ui/button-variants.ts` holds the button classes for both Solid and Astro buttons; it must not import Solid. Use `ui/Button` when a caller passes extra classes that need `cn` merging. An island that only needs a variant passes `buttonVariants(...)` to UI SDK's `Button` directly, so it doesn't load `cn`'s merge engine.
- `src/server/`: server-side data fetchers used by the API route. HTTP routes stay in `src/pages/api/`.
- `src/lib/markdown/`: Satteri Markdown plugins registered in `astro.config.ts`.
- `integrations/`: build-time Astro integrations (`astro-solid-v2/`), with their tests beside them.

See `docs/git-hooks.md` for checks and hooks.
