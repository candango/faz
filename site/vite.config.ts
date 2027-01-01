import { defineConfig } from "vite";

// pnpm exec vite site         opens the site while it is written
// pnpm exec vite build site   writes the pages to site/dist
export default defineConfig({
    // Relative, so the site also works inside a folder, as in GitHub Pages.
    base: "./",
    build: {
        rollupOptions: {
            input: ["index.html", "form.html", "story.html"].map(page => `${import.meta.dirname}/${page}`),
        },
    },
    resolve: { conditions: ["browser"] },
    server: { port: 8083, strictPort: true },
    preview: { port: 8084, strictPort: true },
});
