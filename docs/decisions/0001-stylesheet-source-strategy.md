# 0001: Stylesheet source strategy after Less

- **Status:** Open
- **Date:** 2026-10-07
- **Related:** `faz-native-ui-toolkit` charter (task `f3a7976d`)

## Context

Faz compiles its stylesheets with Less today:

- `package.json` runs `lessc` on `stylesheets/faz.less` and
  `stylesheets/showcase.less` to produce `dist/css/*.css`.
- `stylesheets/faz.less` only composes partials through `@import`.
- Vite builds the JavaScript since 0.7.0, with `target: "esnext"`. The options
  below were written for the previous esbuild script.

Faz targets HTML-first consumers: server-rendered Go templates with htmx,
legacy PHP pages, and Bootstrap-influenced layouts. Components must coexist
with the host page CSS and must not require a frontend runtime.

Native CSS now covers most of what Less was used for:

| Less/Sass feature | Native CSS replacement |
|---|---|
| Variables | Custom properties (`--faz-*`), runtime and cascading |
| Nesting | CSS Nesting |
| Partials | `@import`, including `@import url(x.css) layer(...)` |
| Color functions | `color-mix()`, relative color syntax |
| Math | `calc()`, `clamp()`, `min()`, `max()`, `round()` |
| Scoping | `@scope`, `:where()`, `:is()` |
| Mixin-generated variants | Variants that only reassign custom properties |

Still missing natively: mixins and functions (`@function`/`@mixin` are not
Baseline yet) and loops. Production bundling of `@import` chains still needs
a build step.

## Decided

- **Less is removed.** No new Less code. Migrating the existing Less
  partials is its own plan, not part of the UI toolkit charter.

## Open question

Should Faz keep a **single native CSS source**, or split into **Sass for
legacy consumers and native CSS for greenfield consumers**?

### Option A: single native CSS source (current leaning)

```
faz core      -> native CSS (single source)
                 \-- esbuild target -> output lowered to the browser floor
legacy        -> same CSS + optional token bridge (--bs-* -> --faz-*)
faz-bootstrap -> adapter; any Sass need stays isolated there
```

- Old browsers: esbuild lowers modern syntax (for example nesting) according
  to `target`. One source, one build.
- Host CSS conflicts: handled by `@layer`, the `faz-` prefix and `:where()`,
  not by a preprocessor.
- Bootstrap 5.3 exposes `--bs-*` custom properties, so a plain CSS bridge can
  map them onto Faz tokens without a Sass dependency.
- No new toolchain dependency; esbuild is already in the build.

### Option B: Sass for legacy, native CSS for greenfield

- Fits consumers that customize Bootstrap through its Sass sources
  (`$primary` and similar), including Bootstrap 4, which is Sass-only.
- Cost: every component is maintained twice, the two outputs drift, test
  effort doubles, and Faz gains a new build dependency it does not have today.

## What has to be answered to close this

1. **Browser floor.** Which browsers must legacy consumers support? This sets
   the esbuild `target` and decides whether features such as nesting and
   `@scope` can ship as written or must be lowered or avoided.
2. **Sass-only consumers.** Is there a real consumer that can only integrate
   through Bootstrap Sass variables (for example, stuck on Bootstrap 4)? If
   so, does that belong in `faz-bootstrap` instead of the core?
3. **Layer contract.** Which `@layer` names does Faz publish, and how do host
   pages order them relative to their own CSS?
4. **Token bridge.** Does the `--bs-*` to `--faz-*` mapping ship in the core,
   as an optional file, or in `faz-bootstrap`?
