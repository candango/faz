# Candango Faz

Candango Faz is a Web Components toolkit for incremental modernization of legacy applications.

It provides a small substrate for replacing tangled server-rendered UI fragments with reusable custom elements. A common target is an existing PHP or server-rendered application where markup, conditionals, Bootstrap classes, and imperative JavaScript are mixed together. Faz lets teams replace those fragments gradually with focused HTML tags instead of stopping the business for a full rewrite.

*Faz* is Portuguese for *makes*. Faz makes tags:

```ts
import { fazElement } from "faz";

fazElement("faz-alert", {}, tag => {
    tag.querySelector("button")?.addEventListener("click", () => tag.remove());
});
```

```html
<faz-alert>Order saved. <button>Close</button></faz-alert>
```

The page keeps writing HTML, from PHP, Rust, Go or a plain file, and the tag brings the behavior.

## Purpose

Faz is designed for progressive migration:

1. Find a painful legacy UI fragment.
2. Extract its behavior and presentation into a Faz component.
3. Replace the legacy fragment with a custom element tag.
4. Keep the surrounding application running.
5. Repeat safely, one UI island at a time.

The project is intentionally HTML-first. Components should be easy to consume from plain HTML, server-rendered templates, and older Bootstrap-based pages.

## Installation

This page describes 0.7.0, which is a release candidate:

```bash
npm i faz@next
```

```bash
pnpm add faz@next
```

Without `@next` you get 0.6.1, which has another API. Moving from it is in the [release notes](docs/releases/0.7.0.md).

## Package entrypoints

The package exposes built ESM and declaration artifacts through the package export map:

```ts
import {
  bindReactive,
  fazElement,
  fazForm,
  fazPaginator,
  randomId,
  toBoolean,
} from "faz";
```

Additional public entrypoints:

```ts
import { bindReactive } from "faz/reactivity";
import { fazPaginator } from "faz/paginator";
```

`faz/esbuild` has a plugin for building against a [local Faz checkout](docs/linking-and-solid.md).

The TypeScript source is in the package for reading and debugging, but it is not an entrypoint: a page that loaded both would have two copies of the engine.

## Guides

- [Making tags with Faz](docs/guide.md): start here.
- [Encapsulation model](docs/encapsulation-model.md): what a Faz tag is responsible for, and why.
- [Developing against a local Faz checkout](docs/linking-and-solid.md): linking a downstream project with a single `solid-js`.
- [What is new in 0.7.0](docs/releases/0.7.0.md), and how to move from 0.6.
- [Roadmap](docs/roadmap.md).

## Development

This project uses pnpm.

Install dependencies:

```bash
pnpm install
```

Run the full build:

```bash
pnpm run build
```

Run tests:

```bash
pnpm test
```

Serve the showcase at http://localhost:8082, with Vite:

```bash
pnpm run showcase
```

Each page of the showcase has the steps to test it. Opening http://localhost:8082/#run does all of them.

Serve the project site, in `site/`, at http://localhost:8083:

```bash
pnpm exec vite site
```

## Build and distribution

The build generates:

- `dist/js/*` bundled ESM artifacts;
- `dist/types/*` TypeScript declarations.

The package entrypoint is `dist/js/index.js`, and the public type entrypoint is `dist/types/index.d.ts`.

Before publishing or testing downstream consumers, run:

```bash
pnpm install --frozen-lockfile
pnpm run build
pnpm test
pnpm pack
```

## License

Candango Faz was licensed under Apache-2.0 from 2018 to 2025.

Since 2026 it is licensed under the MIT License.
