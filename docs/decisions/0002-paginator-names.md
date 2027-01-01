# 0002: Names and behavior of fazPaginator

- **Status:** Accepted, except the open question
- **Date:** 2026-12-28
- **Ticket:** candango/faz#182

## Context

`FazPaginator` was a class with 18 calculations until 0.6.1. The candidate
0.7.0-rc.1 replaced it with `fazPaginator`, a function with 9 of them, some
under other names. The server sending the HTML did not require any of that, and
the pagination of `faz-bootstrap` uses 16 of the 18.

So the calculations came back, inside the function:

```ts
const paginator = fazPaginator(tag); // reads and writes the tag
const paginator = fazPaginator();    // keeps its own values
```

**The shape is a function that returns a live object, as in Solid. The logic is
the one of 0.6.1.** Compared over 2200 combinations, the 18 results are equal.

## How names are chosen

The style is the one of Go: what comes before the dot is part of the name.

- Do not repeat it: `paginator.window(2)`, not `paginator.windowPages(2)`.
- No `get` in front.
- Short is not the goal. A longer name stays when it says what a shorter one
  hides, and names of a family stay alike.
- Accept anything with the right values: a tag or a plain object.

## Decided

| 0.6.1 | 0.7.0 | Why |
|---|---|---|
| `currentFirstPage` | `blockStart` | It reads as page 1, but it is the first page of the block |
| `currentLastPage` | `blockEnd` | The pair of the one above |
| `safePage` | `safePage` | Next to `page`, it says which of the two is valid |
| | `outOfRange` | New: whether `page` asks for a page that does not exist |
| | `window(size)` | New: the pages around the current one |

The other 15 keep their names: `pages`, `blocks`, `block`, `blockPages`,
`pagesInLastBlock`, `recordsInLastPage`, `firstRecord`, `lastRecord`,
`isCurrentPage()`, `isFirstPage`, `isLastPage`, `isFirstBlock`, `isLastBlock`,
`hasMultiplePages` and `hasMultipleBlocks`.

### A page that does not exist

Reading `safePage` gives the last page when the number is too high, and page 1
when it is too low, as `get_page()` does in Django. **Reading it no longer
changes `page`.** In 0.6.1 it did, and since most calculations read `safePage`,
the number that was asked for was lost before anyone could check it.

With that, both common behaviors are possible:

```ts
paginator.page = 500; // there are 10

paginator.safePage;   // 10: show the last one, as in Django
paginator.outOfRange; // true: say that it does not exist, as in Kaminari
```

Who wants the old behavior writes it: `paginator.page = paginator.safePage`.

The cost: the lines of the 0.6.1 test that expect `page` to correct itself
change, and a tag keeps `page="500"` until something sets it.

### Blocks and windows

With 10 pages, on page 7:

```ts
paginator.blockPages; // blocks of 5:      [6, 7, 8, 9, 10]
paginator.window(2);  // two on each side: [5, 6, 7, 8, 9]
```

A block changes all at once. A window moves with the page. Laminas has both, as
the styles `Jumping` and `Sliding`; Kaminari calls the second one `window`.

Near the ends the window is filled: on page 1, `window(2)` is `[1, 2, 3, 4, 5]`
and not `[1, 2, 3]`, so the number of buttons does not change. It is shorter only
when there are fewer pages.

`window` is also a global of the browser, so do not take it out of the object
with `const { window } = paginator`.

## Open

1. **An empty list.** With no records, `firstRecord` and `lastRecord` give 1 and
   10, as in 0.6.1. They could give 0 and 0.

## Not covered

Lists without a total and lists by cursor have no page numbers. The server sends
the link to the next part, and htmx is enough for that.

## Sources

- [Django: Paginator](https://docs.djangoproject.com/en/5.2/ref/paginator/)
- [Kaminari](https://github.com/kaminari/kaminari)
- [Laminas: scrolling styles](https://docs.laminas.dev/laminas-paginator/v3/usage/)
