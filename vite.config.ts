import { defineConfig } from "vitest/config";
import { fakeServer } from "./showcase/fake-server.ts";

// pnpm run build packs the library, pnpm test reads the same file, and
// pnpm run showcase serves the showcase folder.
export default defineConfig({
    plugins: [fakeServer],
    publicDir: false,
    resolve: {
        conditions: ["development", "browser"],
    },
    server: { port: 8082 },
    test: {
        environment: "jsdom",
        // Node would load the server build of solid-js, where effects do not run.
        server: { deps: { inline: [/solid-js/] } },
    },
    build: {
        outDir: "dist/js",
        sourcemap: true,
        target: "esnext",
        lib: {
            // The entries of "exports" in package.json.
            entry: {
                index: "src/index.ts",
                paginator: "src/paginator.ts",
                reactivity: "src/reactivity.ts",
            },
            formats: ["es"],
        },
        rollupOptions: {
            // Two copies of solid-js do not share signals: the project has the only one.
            external: /^solid-js(\/|$)/,
        },
    },
});
