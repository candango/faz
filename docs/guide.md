# Making tags with Faz

*Faz* is Portuguese for *makes*. Faz makes tags: you write HTML, from any
server, and the tag brings its behavior.

This guide covers Faz 0.7.0. The reasons behind it are in the
[encapsulation model](encapsulation-model.md).

## A first tag

The page has the markup:

```html
<order-card total="42">
    Total: <output>42.00</output>
    <button>Add one</button>
</order-card>
```

The CSS styles the tag:

```css
order-card { display: flex; gap: 1rem; padding: 1rem; }
order-card[hidden] { display: none; }
```

The second line matters: a tag with a `display` of its own ignores the `hidden`
attribute without it.

The script says what happens:

```ts
import { fazElement } from "faz";

fazElement("order-card", { total: { type: Number, default: 0 } }, tag => {
    tag.keep(() => {
        // Looked up here, so it is found again when the server swaps the content.
        const output = tag.querySelector("output")!;
        output.textContent = tag.total.toFixed(2);
    });

    tag.addEventListener("click", event => {
        if ((event.target as Element).closest("button")) {
            tag.total += 1;
            tag.emit("change", { total: tag.total });
        }
    });
});
```

`fazElement` takes three things: the name of the tag, its attributes, and a
function that runs once for each tag, when its content is in place.

**The script never builds what the page can send.** The browser paints the HTML
and the CSS first. When the script arrives it only adds behavior, so nothing
moves on the screen.

**A tag that only needs CSS needs no script.** Write `<order-note>` in the page
and style `order-note`: the browser accepts any name with a hyphen. Faz does not
know that tag, so it has no properties and fires no events.

Load the CSS with a `<link>` in the `<head>`. Styles that arrive with the script
make the page jump.

## Attributes

The table lists what a page can write on the tag. Each entry becomes a property
of the tag, with the right type:

```ts
fazElement("order-list", {
    label: { type: String, default: "Orders" },
    maxItems: { type: Number, default: 10 },
    open: { type: Boolean, default: false },
    filters: { type: JSON },
    kind: { type: (text: string) => text.toLowerCase() },
}, tag => {
    tag.maxItems; // a number
});
```

```html
<order-list max-items="5" open></order-list>
```

| | |
|---|---|
| `type` | `String`, `Number`, `Boolean`, `JSON`, or a function that receives the text |
| `default` | The value while the attribute is absent. It is not written on the tag |
| `reflect` | Whether setting the property writes the attribute |

- A name with capitals has hyphens in the page: `maxItems` is `max-items`.
- A `Boolean` is on when the attribute is present and is not `"false"`. In CSS:
  `order-list[open]:not([open="false"])`.
- The attribute and the property follow each other. It does not matter whether
  the page, the server or your code made the change.
- Text, numbers and flags are written back to the attribute. Use
  `reflect: false` when the attribute is only the starting value, like the
  `value` of a native field.
- A text that cannot be read logs a warning and gives the default. A name that
  the browser already uses, such as `title`, logs a warning too.

These are all the attributes a tag has. Nothing is built in, so a tag that can
be `disabled` says so in its table.

## Reacting to changes

`tag.keep(update)` runs `update` at once and again whenever something it read
changes:

```ts
tag.keep(() => {
    tag.setAttribute("aria-expanded", String(tag.open));
});
```

**Use `keep` for everything the tag adds to the markup**, such as roles and
extra elements. The server can rewrite the content of a tag at any moment, and
`keep` puts the additions back.

**The function can run many times**, also right after its own changes. Write it
so that running it again changes nothing: set a value, or check before adding.
Do not call `addEventListener` inside `keep`, because each run would add one
more listener. Listeners go directly in the setup function.

`keep` stays on while the tag exists, also while it is out of the page.

## While the tag is in the page

`tag.repeat(update, milliseconds)` runs `update` when the tag enters the page and
then at each interval:

```ts
tag.repeat(refresh, 60_000);
```

Faz stops the timer when the tag leaves and starts it again if the tag returns.

For anything else that has to be turned off, use `tag.whileLive(start)`. You say
how it starts and return how it stops. Faz calls each one at the right moment:

```ts
tag.whileLive(() => {
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
});
```

It is for listeners on `document` or `window` and for open connections. A
listener on the tag itself does not need it.

## State of the tag

For state that the page should not see, use a Solid signal:

```ts
import { createSignal } from "solid-js";

const [loading, setLoading] = createSignal(false);
tag.keep(() => tag.toggleAttribute("aria-busy", loading()));
```

## Talking to the page

`tag.emit("change", detail)` fires a `faz-change` event that bubbles. The page
listens like to any other event:

```js
document.addEventListener("faz-change", event => {
    if (event.target.matches("order-card")) console.log(event.detail.total);
});
```

| Event | From | When |
|---|---|---|
| `faz-init` | Every tag made with `fazElement` | Once, when it is ready |
| `faz-change` | Tags with a choice or a value | The user changes it |
| Others, such as `faz-search` | The tag that needs it | See the tag |

- Events also arrive from tags nested inside, so check `event.target`.
- To receive the `faz-init` of tags already in the page, register the listener
  in a plain `<script>`. Module scripts run later.
- With htmx, `hx-trigger="faz-change"` is enough to call the server.

### Events that the page answers

`emit` only tells. When the tag needs something back, make an event with a
method for the answer:

```ts
class PriceEvent extends Event {
    answer?: number | Promise<number>;

    constructor(public readonly product: string) {
        super("faz-price", { bubbles: true });
    }

    respondWith(price: number | Promise<number>) {
        this.answer = price;
    }
}

const event = new PriceEvent("coffee");
tag.dispatchEvent(event);
const price = await (event.answer ?? 0); // 0 when nobody answered
```

```js
document.addEventListener("faz-price", event => {
    event.respondWith(fetch(`/price/${event.product}`).then(answer => answer.json()));
});
```

The page has to call `respondWith` inside the listener, before any `await`. The
name `respondWith` is the one the browser uses in service workers.

A tag never listens to its own events. For that there are signals and `keep`.

## Methods

What the function returns becomes the public methods of the tag:

```ts
fazElement("order-dialog", { open: { type: Boolean, default: false } }, tag => {
    return {
        close() { tag.open = false; },
    };
});
```

```js
document.querySelector("order-dialog").close();
```

They exist when `faz-init` fires, not before. Prefer an attribute when it is
enough: the page can write `open`, but it cannot call a method from HTML.

## Tags inside tags

They need nothing special. Each tag handles its own content, and a parent learns
about a child through events. Two rules:

- Listen on the tag, not on elements inside it, when content can arrive later.
- Ignore what belongs to a nested tag of the same kind:

  ```ts
  const mine = (element: Element) => element.closest("faz-accordion") === tag;
  ```

A tag added later must end up the same as one born in the page. Read the content
when you need it instead of keeping a list of it.

## Sharing logic

Put the logic outside the tag and use it inside. Faz brings `fazPaginator` for
page math:

```ts
import { fazElement, fazPaginator } from "faz";

fazElement("order-pages", {
    count: { type: Number, default: 0 },
    page: { type: Number, default: 1 },
    perPage: { type: Number, default: 10 },
    perBlock: { type: Number, default: 10 },
}, tag => {
    const paginator = fazPaginator(tag);

    tag.keep(() => {
        tag.textContent = `Page ${paginator.safePage} of ${paginator.pages}`;
    });
});
```

With a tag, `fazPaginator` reads and writes its attributes, so there is no second
copy of the state. Ask it by name: `isFirstPage`, `isLastBlock`,
`hasMultiplePages`, `blockPages`, `firstRecord`.

`page` is the number that was asked for, and `safePage` is the nearest page that
exists. `outOfRange` tells when they differ. For the numbers to show, `blockPages`
changes a whole block at a time and `window(2)` keeps two pages on each side:

```ts
const paginator = fazPaginator({ count: 95, page: 7, perPage: 10, perBlock: 5 });
paginator.blockPages; // [6, 7, 8, 9, 10]
paginator.window(2);  // [5, 6, 7, 8, 9], and [1, 2, 3, 4, 5] on page 1
```

For the next and the previous page, start from `safePage`. With `page` at 500 in a
list of 10, `page - 1` asks for 499, which does not exist either:

```ts
tag.page = paginator.safePage - 1; // 9
```

It also works with a plain object, which makes it easy to test:

```ts
fazPaginator({ count: 95, page: 1, perPage: 10, perBlock: 10 }).pages; // 10
```

And with nothing. Then it keeps its own values, as signals, starting on page 1
with 10 records per page and 10 pages per block:

```ts
const paginator = fazPaginator();
paginator.count = 95;
paginator.pages; // 10
```

`fazForm` reads the form that is already in the page and keeps its errors by
field, as a signal:

```ts
const form = fazForm(tag);
form.values; // { email: "ana" }
form.pushError("email", "Not a valid address");

tag.keep(() => {
    output.textContent = form.getErrorsFor("email").join(", ");
});
```

It also has `action`, `method`, `hasErrors()`, `hasErrorsFor("email")`,
`clearErrorsFor("email")` and `clearErrors()`.

Attributes are shared the same way: keep a table and spread it,
`{ ...common, total: { type: Number } }`.

## Content that only exists later

Search results and page links are not in the HTML of the page, so the script
creates them. Solid's JSX is a good fit. Render into a place of its own and,
when it changes the size of the tag, reserve the space in the CSS.

The server can remove that content too. Create it once and let `keep` put it
back:

```tsx
const content = createRoot(() => <div>{/* ... */}</div>) as HTMLElement;

tag.keep(() => {
    if (content.parentNode !== tag) tag.append(content);
});
```

Solid cannot take over HTML that is already in the page. For that, use `keep`.

### A list that loads as you scroll

With htmx this needs no tag. The last row asks for the next page when it shows
up, and is replaced by the answer: more rows and a new last row.

```html
<li hx-get="/orders?page=2" hx-trigger="revealed" hx-swap="outerHTML">Loading more...</li>
```

Without htmx, make a tag that watches the last row inside `whileLive`. The
showcase has one over `fazPaginator`, with the error of the server handled:
[scroll.ts](../showcase/src/scroll.ts).

## Large tags

There is no class to extend. Split a large tag into functions that receive it:

```ts
fazElement("order-nav", {}, tag => {
    addTabs(tag);
    addMenus(tag);
});
```

## Types in the editor

Tell TypeScript about the tag, and `querySelector("order-card")` knows its
properties:

```ts
import type { FazElement } from "faz";

const attrs = { total: { type: Number, default: 0 } };

declare global {
    interface HTMLElementTagNameMap {
        "order-card": FazElement<typeof attrs, { close(): void }>;
    }
}
```

The second part lists the methods, if there are any.
`FazTagAttributes<typeof attrs>` gives the attributes for JSX, with hyphens.

## Testing a tag

A test puts the HTML in the page, as the server would, and waits one step: setup
runs right after the tag enters the page, not during it. With Vitest and jsdom:

```ts
import { expect, test } from "vitest";
import "../src/order-card";

const show = async (html: string) => {
    document.body.innerHTML = html;
    await Promise.resolve();
};

test("adds one", async () => {
    await show(`<order-card total="1"><output></output><button>Add</button></order-card>`);
    document.querySelector("button")!.click();
    expect(document.querySelector("output")!.textContent).toBe("2.00");
});
```

- Changing a property updates the tag at once. An edit from outside, such as
  `innerHTML`, needs the same `await` before you check what `keep` put back.
- jsdom does not draw. Sizes, colors, `::before` and what is visible need a real
  browser.

## Shipping your tags

People who use your tags need two files and no Node:

```html
<link rel="stylesheet" href="/static/tags.css">
<script type="module" src="/static/tags.js"></script>
```

With esbuild:

```bash
esbuild src/tags.ts --bundle --format=esm --minify --outfile=dist/tags.js
```

With Vite:

```js
export default {
    build: { lib: { entry: "src/tags.ts", formats: ["es"], fileName: "tags" } },
};
```

- **Make one file per project.** Two files on a page bring two copies of Solid
  and may define the same tag twice, which is an error.
- For a package that other projects bundle, leave `faz` and `solid-js` out with
  the `external` option.
- With JSX, add the Solid plugin of your bundler.
- To develop against a local Faz, see
  [linking-and-solid.md](linking-and-solid.md).

## Checked with

Chromium 159, Firefox 162, jsdom and htmx 4.0.2. Safari is not verified yet.
