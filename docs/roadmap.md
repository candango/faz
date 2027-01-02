# Roadmap

What comes after the model described in the [guide](guide.md). The order can
change; what is already in 0.7.0 is in the
[release notes](releases/0.7.0.md).

## Now: release 0.7.0

The engine, its docs and the Vite build are ready, and the packed file works in
the `faz-bootstrap` draft. Left to do:

- Publish 0.7.0-rc.2, with the paginator and the form settled.
- Move the pagination of `faz-bootstrap` to it.
- Check Safari.
- Publish 0.7.0.

## Next: move faz-bootstrap

A local draft with every component proves the engine, with tests and browser
checks. Next, `faz-bootstrap` itself: every component moves to the new model and to Bootstrap 6. The scenarios are
drafted in `docs/components.md` of `faz-bootstrap`. That project is coordinated
from this repository for now. Tickets: candango/faz#179 and
candango/faz-bootstrap#45.

Moving real components decides what Faz still needs. Nothing is added to the
core before a component asks for it.

## Later

| Idea | Why | State |
|---|---|---|
| Tag completion in HTML and PHP files | Most pages are not TypeScript | To generate from the attribute tables, with a description in each entry |
| Documentation site | The guide and the components with live examples | `site/` has the home, a form and the story, and no address yet. The reference can share the attribute tables with the item above |
| State in the URL | A link that opens the right tab or page | Needs a decision on the back button |
