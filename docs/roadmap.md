# Roadmap

What comes after the model described in the [guide](guide.md). The order can
change; what is already in 0.7.0 is in the
[release notes](releases/0.7.0.md).

## Now: release 0.7.0

The engine and its docs are ready. Left to do:

- Move the build to Vite, as an initiative of its own.
- Check Firefox, Safari and a real pointer.
- Publish.

## Next: move faz-bootstrap

Every component moves to the new model and to Bootstrap 6. The scenarios are
drafted in `docs/components.md` of `faz-bootstrap`. That project is coordinated
from this repository for now. Tickets: candango/faz#179 and
candango/faz-bootstrap#45.

Moving real components decides what Faz still needs. Nothing is added to the
core before a component asks for it.

## Later

| Idea | Why | State |
|---|---|---|
| Tag completion in HTML and PHP files | Most pages are not TypeScript | To generate from the attribute tables, with a description in each entry |
| Documentation site | Live examples, in the structure of the Bootstrap 6 site with our own identity | Shares the attribute tables with the item above |
| State in the URL | A link that opens the right tab or page | Needs a decision on the back button |
| Browser checks in the repository | The current ones are temporary scripts | Part of the refactor |
