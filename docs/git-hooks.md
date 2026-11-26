# Git hooks

Commit checks use Vite+ (`vp hooks` and `vp staged`), configured in `vite.config.ts` and `.vite-hooks/pre-commit`.

## Install in each clone

If an older clone still points `core.hooksPath` at `.husky` or `hk`, unset it first before enabling Vite+ hooks:

```sh
git config --local --unset core.hooksPath 2>/dev/null || true
vp hooks enable
```

Dependency installation does not install hooks automatically. Repeat `vp hooks enable` in each independent clone; linked worktrees share the repository's hook configuration.

## Run checks

```sh
vp run check
vp run typecheck
vp exec astro sync && vp check --fix
```

The pre-commit hook runs `vp exec astro sync` (to keep `.astro/types.d.ts` current) followed by `vp staged` (Oxfmt, Oxlint, and `tsrs` type-aware checks on staged files).
