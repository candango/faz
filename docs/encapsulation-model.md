# Encapsulation model

What a Faz tag is responsible for, why, and how each point was checked. To write
one, start with the [guide](guide.md).

- **Status:** The model of Faz 0.7.0. The components named here are in
  `faz-bootstrap`, on their way to its next version.
- **Evidence:** Chromium 159 and Firefox 162 with real mouse and keyboard
  input, unless noted. Safari is not verified.

## The idea

A page author writes one tag and gets a working feature, without writing
JavaScript:

```html
<faz-bs-accordion single>
    <input type="search" placeholder="Search">
    <details open><summary>Delivery</summary><p>Three days.</p></details>
    <details><summary>Payment</summary><p>Card or transfer.</p></details>
</faz-bs-accordion>
```

Each part has one job:

| Part | Job |
|---|---|
| HTML | Says what is on the screen, and comes ready from the page |
| CSS | Styles the tag itself, from the first paint |
| JavaScript | Adds behavior to what is already there |

## Concepts

### 1. The first paint is the final structure

The page jumps when JavaScript builds something different from what the browser
already painted. Moving children is not the cause by itself, but a component
that never builds a wrapper has no reason to move them.

**Validated.** The `faz-bs-nav` of 0.2.1 moves 4 children and goes from 88px to
66px when a delayed script arrives. The new one moves none and does not change.
Faz 0.7.0 has no other way to render: the setup function never builds the
initial markup.

### 2. Components nest without knowing each other

A parent does not rebuild or move a child. The child handles itself and
announces changes with a bubbling event. A parent handles only its own items,
not those of a nested component of the same kind.

**Validated** with three nested navs, a menu inside a nav with tabs, and an
accordion inside an accordion.

### 3. Features come with the tag

In order of preference:

1. **Always on**, when nobody would want it off: arrow keys, focus, ARIA.
2. **An attribute** turns on an option: `single`.
3. **An element inside** turns on a feature: a search input filters the items.
4. **An event** (`faz-change`) lets the page go further.

**Validated** with the accordion pilot.

### 4. The browser comes first

When the platform has the feature, the tag builds on it: `<details>` for an
accordion, `<dialog>` for a modal, real `<button>` and `<a>` for actions and
links. They work before the script loads, and without it.

**Validated** for `<details>`, `<button>` and `<a>`. Not tried for `<dialog>`.

### 5. Behavior is ours, Bootstrap is a theme

A tag does not depend on Bootstrap class names or on its JavaScript. It may read
Bootstrap color variables, always with a fallback:

```css
color: var(--bs-link-color, #0d6efd);
```

**Validated:** the nav does not jump with or without Bootstrap on the page.

### 6. Signals hold what changes

Solid does not build the initial markup, and it cannot adopt markup it did not
render. Signals and effects update elements that are already there. JSX is for
content that only exists later, such as search results.

**Validated** with the filterbox: remote search, loading, error and empty states,
answers out of order and a form value, on signals, with JSX only for the list.

### 7. State only the browser knows must be read early

The URL and the browser storage cannot be reflected in the HTML the page sends.
A component that reads them after the first paint changes what the user already
sees. Loading its script in the `<head>`, without `type="module"` or `defer`,
lets it run before the paint.

**Validated** with the accordion pilot, also on a page that arrives in parts.
The cost is that the page waits for that script, as it does for CSS, so this is
only for components that need it.

When the URL and another source disagree, **the URL wins**.

### 8. Added later is the same as born in the page

A component ends in the same state whether its markup came with the page, was
inserted at once, or arrived one element at a time. Nothing may depend on the
order of arrival, so setup reads the current markup instead of remembering it.

**Validated** by a test that builds each component in every way and compares the
results. It covers tabs, menus, the filterbox and the pagination.

### 9. The server can rewrite the tag at any time

A swap that replaces a tag creates a new one, which sets itself up. A morph
swap keeps the tag alive and makes its DOM equal to the HTML from the server, so
it removes everything the component added. What a component adds goes through
`keep()`, which puts it back.

When the server and the user disagree, **the server wins**: a morph with tab 1
active closes the tab 2 the user opened. A server that must respect the choice
has to know it, for example from the URL.

**Validated** with htmx 4.0.2: replace, append, out-of-band, content loaded when
a tab opens, a request on `faz-change`, and morph on the nav, the menu and the
filterbox. An open list or menu closes on a morph; typed text and focus stay.

### 10. Signals inside, events outside

State that only the component cares about is a signal. What the page may want to
know is an event. Mixing the two has been tried: from December 2023 to September
2024 each property fired its own event and components listened to themselves,
which rebuilt signals by hand and was replaced by Solid.

A page customizes a component by answering its events, not by passing function
names in attributes, which needed `eval`.

**Validated** with `faz-init`, `faz-change` and the `faz-search` of the filterbox.

### 11. Compose, do not inherit

The browser requires a class, so `fazElement` makes a small one that calls
functions, and nobody extends it. Everything is composed:

| To share | Use |
|---|---|
| Logic, such as page math | A function: `fazPaginator(tag)` |
| Attributes | A table to spread |
| Parts of a large tag | Functions that receive the tag |

Inheritance brings the whole parent. Composition brings what was asked for, and
the logic can be tested without a screen.

**Validated** with `faz-bs-pagination`, rewritten from 348 lines to about 70.

### 12. Names say what things are

A lowercase `faz` makes, an uppercase `Faz` is what was made: `fazElement` makes
a `FazElement`, which is only a type. Faz does not borrow the vocabulary of application frameworks:
there is no `use...` and no `props`. Someone coming from PHP should not need to
know them.

## Open

- **State in the URL as a common feature** of all components, including what the
  back button does. An idea only.
- **Editor support in HTML and PHP files**, from a file generated out of the
  attribute tables.
- **Safari.**

## Where things are documented

Concepts and rules of the framework live in this repository. What is specific to
Bootstrap, such as the move to version 6, lives in `faz-bootstrap`.
