# Render model and Solid in server-rendered (Go + htmx) consumers

- **Date:** 2026-10-07, updated 2026-10-21
- **Status:** Research. Superseded for new components by
  the [encapsulation model](../encapsulation-model.md): the tag itself is styled, instead of
  wrapping Bootstrap markup as proposed under "Enhancement mode rule".
- **Related:** `core-host-reflection` (task `0676f821`),
  `framework-refactory` (task `2ef6c548`), `faz-native-ui-toolkit`
  (task `f3a7976d`), [0001](../decisions/0001-stylesheet-source-strategy.md)

## Question

Does the current Faz core fit consumers that render HTML on the server (for
example Go templates with htmx, or legacy PHP) and expect components to
enhance that HTML instead of replacing it?

## Findings

### How Solid is used today

- Solid is used in the core only as a signal store. `bindReactive` in
  `src/reactivity.ts` creates one `createSignal` per property and hides it
  behind a getter and setter.
- The core has no JSX and no Solid `render()` call. `src/form.tsx` has the
  `.tsx` extension but contains no JSX.
- `createRoot` and `createEffect` are imported in `src/element.ts:4` but not
  used.
- JSX rendering is expected in subclasses, such as those in `faz-bootstrap`.
- `solid-js` is a peer dependency and is marked `external` in `build.mjs:22`,
  so consumers share a single Solid runtime.

### Friction points, most severe first

1. **Bare `solid-js` import.** Because `solid-js` is external,
   `dist/js/index.js` keeps `import ... from "solid-js"`. A plain server-rendered
   page without a bundler cannot resolve that specifier. The consumer needs a
   bundler or an import map. This conflicts with the goal of using Faz from a
   legacy template with a simple tag. The cause is the shared runtime, not
   Solid itself.

2. **Render replaces the server HTML.** `render()` (`src/element.ts:419`) calls
   `collectChildren()` (`src/element.ts:361`), which removes every child of the
   host. The subclass `show()` then builds markup in JavaScript, and
   `placeBackChildren()` (`src/element.ts:382`) re-inserts the original children
   inside the generated first child (`addChild`, `src/element.ts:341`). The
   server-rendered HTML is treated as input, not as the final DOM. Without
   JavaScript there is no usable component, and the structure changes
   underneath htmx.

3. **MutationObserver re-parents htmx insertions.** `setupMutationObserver()`
   (`src/element.ts:164`) moves nodes added directly to the host into the
   internal container (`src/element.ts:185`). It works, but Faz reorganizes
   DOM that htmx has just placed. The closed plan
   `fix-core-mutation-observer-remap` shows this friction has already caused a
   defect once.

4. **Attributes are read only in the constructor.** The attribute loop at
   `src/element.ts:69` runs once. There is no `observedAttributes` or
   `attributeChangedCallback`. When the server changes an attribute after
   upgrade (`hx-swap-oob`, idiomorph morphing), internal state does not
   follow. This is the gap targeted by task `0676f821`.

5. **`display: contents` on the host.** Set at `src/element.ts:127`. The host
   has no box, so classes htmx puts on it (such as `htmx-request`) have no
   visual effect. `display: contents` also has a history of accessibility bugs
   when the element carries a role.

### Summary

Solid as a signal store is cheap and is not the core problem. The problem is
the "collect children, build in JavaScript, put children back" render model.
It was designed for components that generate their own UI, not for
components that enhance HTML delivered by the server.

### How `faz-bootstrap` depends on Solid

Measured on `faz-bootstrap` `51120f3` (v0.2.1):

- 28 of 30 components implement `show()` with Solid JSX mounted through
  `render()` from `solid-js/web`, onto the host or a parent container. Only
  `faz-bs-collapse` and `faz-bs-nav-item-content` use plain DOM.
- JSX expressions read core property getters (`class={this.classNames}`,
  `disabled={this.disabled}`). Their reactivity depends on core properties
  being Solid signals.
- `createEffect` appears in `input/filterbox.tsx` (`selectedName`),
  `breadcrumb/breadcrumb-item.tsx` (`link`) and `bs-theme.ts`. The first two
  watch a single core property. `bs-theme.ts` uses a module-level signal on
  `window` and does not touch the core.
- `bindReactive` is called directly by `bs-element`, `button`, `nav`,
  `nav-item`, `nav-tab` and `filterbox`.
- Ten files import from `faz/src`, which the package exports as raw
  TypeScript: `bs-element`, `bs-tsx`, `button`, `filterbox`, `nav`,
  `nav-item`, `nav-item-content`, `nav-tab`, `navbar-brand`, `pagination`.

Lifecycle gaps found in the same pass:

- There is no `onCleanup` or `dispose` anywhere. `render()` roots and the
  `createEffect` calls in `afterShow()` run without an owner and are never
  released, which leaks across htmx swaps.
- The core `render()` runs once (`src/element.ts:404`, guarded by `loading`),
  while `breadcrumb-item` and `navbar-collapse` remove their rendered nodes in
  `disconnect()`. Moving one of them in the DOM (disconnect, then connect)
  likely leaves it without UI. Not verified yet.
- Parent and child talk through direct references (`.parent`,
  `fazChildren`) in `nav`, `nav-item`, `nav-tab`, `collapse`,
  `navbar-collapse`, `breadcrumb-item`, `grid-row` and `grid-col`.
- No component dispatches a `CustomEvent` or implements
  `attributeChangedCallback`. There is no outbound event contract.

### Why children are moved: Bootstrap selectors

Bootstrap ties parent, child and sibling elements together with CSS
combinators. A custom element host between them breaks the styling. The
breadcrumb shows both ways it breaks:

1. **Layout.** `.breadcrumb` is `display: flex`, so the hosts become the flex
   items. `display: contents` on the host fixes this.
2. **Selectors.** The divider comes from
   `.breadcrumb-item + .breadcrumb-item::before`, which needs the `li`
   elements to be adjacent siblings. Selectors match the DOM tree, not the box
   tree, so `display: contents` does not help. Each `li` sits alone inside its
   host and the divider disappears.

This is why the current model renders child markup into the parent
container. The breadcrumb is the simple case. Combinator selectors in
Bootstrap 5.3.8 SCSS:

| Component | Child (`>`) | Sibling (`+`, `~`) |
|---|---|---|
| button-group | 26 | 7 |
| card | 15 | 4 |
| nav | 6 | 0 |
| list-group | 4 | 2 |
| navbar | 3 | 0 |
| pagination | 2 | 0 |

Two cases are stricter than CSS:

- `<ol>` and `<ul>` only allow `li` children. A custom element in between is
  invalid HTML and breaks list semantics for screen readers.
- The HTML parser moves unknown elements out of `<table>` before any
  JavaScript runs. Server-rendered markup cannot carry child custom elements
  inside a table at all.

Customized built-ins (`<li is="...">`) would avoid the wrapper, but Safari
does not implement them, so they need a polyfill.

## Options

| Option | Change | Cost |
|---|---|---|
| **A. Keep Solid signals, add an enhancement mode** | New components can opt out of `collectChildren` and bind to existing markup. The current render model remains for components that need it. | Low. Both models coexist. |
| **B. Replace signals with a native mechanism** | Setters plus `CustomEvent`, or TC39 Signals once available. Removes the bare import, so a plain `<script type="module">` works. | High. 28 of 30 `faz-bootstrap` components depend on Solid tracking core properties; they need a rewrite or an adapter. |
| **C. Document an import map only** | No code change. Documentation shows a `<script type="importmap">` that maps `solid-js`. | Minimal, but consumer friction remains. |
| **D. Native subscriptions on top of Solid signals** | `bindReactive` keeps the Solid signal as storage and also notifies native subscribers from the same setter. `faz-bootstrap` keeps working unchanged. | Low. Improves the API for plain components but keeps the `solid-js` import in the core. |
| **E. Native core with a Solid adapter** | The core stores values natively; `faz-bootstrap` gets an adapter that mirrors properties into signals. Removes `solid-js` from the core. | Medium. Mechanical adapter, duplicated state, ordering contract to define. Blocked by the `faz/src` deep imports and the Solid `JSX` type in `src/element-attributes.ts`. |

Recommendation: **A and D now, E behind a trigger.** Add native
subscriptions to the core, fed by the same setter as the Solid signal, and
build the enhancement mode on them only. If enhancement components need no
Solid API, swapping the storage inside `bindReactive` (option E) becomes a
packaging decision with evidence, and the public API does not change twice.
C stays as a stopgap.

Native subscription semantics to fix before code:

- Synchronous notification after the set, skipped when `Object.is` reports
  the same value, matching the default Solid setter.
- No batching in the core. Consumers that write the DOM coalesce in a
  microtask.
- Derived values stay explicit (computed getters, or listeners on several
  keys). Reimplementing automatic dependency tracking would rebuild Solid.
- Subscriptions take an `AbortSignal` and are released in
  `disconnectedCallback`. Re-subscribing on connect must be idempotent.
- Attributes are input, properties hold the state, bubbling `CustomEvent`s
  are output for htmx and legacy pages.

### Enhancement mode rule

In enhancement mode the host wraps a whole Bootstrap block and never sits
between two elements that Bootstrap ties with a combinator. The server sends
plain Bootstrap markup, one host on the outside enhances it, and child
behavior binds to plain elements through attributes:

```html
<faz-breadcrumb>
  <ol class="breadcrumb">
    <li class="breadcrumb-item"><a href="/">Home</a></li>
    <li class="breadcrumb-item active">Page</li>
  </ol>
</faz-breadcrumb>
```

There is no child to move, so the comment placeholder and the
disconnect-removes-UI path do not apply in this mode.

The spike (task `ccfff456`) validates the rule on three cases of increasing
difficulty: breadcrumb (sibling selector), button-group (most combinators),
and a table. It also checks that a `faz-bootstrap` JSX component keeps
reacting next to a native one, that the native module imports nothing from
Solid, and that both survive a DOM move and an htmx swap.

## Open questions

1. Which existing components must keep the JavaScript render model, and which
   can move to enhancement of server markup?
2. Should the host keep `display: contents`, or should it become a real box
   that htmx state classes can style?
3. How should attribute reflection (task `0676f821`) interact with an
   enhancement mode and with idiomorph morphing?
