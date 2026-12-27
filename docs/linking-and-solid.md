# Developing against a local Faz checkout

How to run a downstream project, such as `faz-bootstrap`, against the Faz
source on your machine, and why the bundle must carry a single `solid-js`.

## The problem

Faz keeps the attributes of a tag in Solid signals. Solid tracks who reads a signal in
module-level state, so a signal created by one copy of `solid-js` is invisible
to effects and JSX created by another copy.

A linked checkout has its own `node_modules`, so a bundler finds two copies:

```
faz/node_modules/solid-js              found by the Faz source
faz-bootstrap/node_modules/solid-js    found by the downstream source
```

The result is silent. The page renders, but changing a property such as
`button.kind = "success"` no longer updates the DOM, and nothing is logged.
**Matching versions does not fix it:** two copies of 1.9.17 fail the same way.

Installing Faz from npm does not cause this. `solid-js` is a peer dependency,
so both sides share the copy installed by the project.

## Setup

1. Link Faz in the downstream project. Keep this change out of commits.

   ```json
   "devDependencies": {
       "faz": "link:../faz"
   }
   ```

2. Keep the downstream `solid-js` within the Faz peer range (`^1.9.17`).

3. Tell the bundler to use one copy.

   **esbuild**, with the plugin shipped by Faz:

   ```js
   import { singleSolid } from "faz/esbuild";

   plugins: [singleSolid, solidPlugin()]
   ```

   The plugin resolves every `solid-js` import from Faz, so the version Faz
   uses always wins.

   **Vite**, with its built-in option:

   ```js
   export default defineConfig({
       plugins: [solid()],
       resolve: { dedupe: ["solid-js"] },
   });
   ```

   Vite resolves from the downstream project, so its version wins.

A build that marks `solid-js` as `external` needs neither: it bundles no copy.

## Why it is not automatic

A package cannot change the build of the project that installs it. esbuild has
no configuration file or plugin discovery, so each build script lists its
plugins.

`vite-plugin-solid` 2.11.12 does set `dedupe` by itself, but only for the dev
server and tests. A production build still bundles two copies unless
`resolve.dedupe` is set. For the same reason, **a passing Vitest run does not
prove that the bundle is correct.**

## Checking a bundle

Build with sourcemaps and count the Solid runtimes. Each file must list at most
one:

```bash
grep -oE '[^"]*solid-js/dist/(solid|dev)\.js' path/to/bundle.js.map
```
