import type { Plugin } from "vite";

// Answers the form and the list of the showcase the way a backend would.
export const fakeServer: Plugin = {
    name: "faz-showcase-server",
    configureServer({ middlewares }) {
        middlewares.use("/save", async (request, response) => {
            let body = "";
            for await (const chunk of request) body += chunk;
            const data = new URLSearchParams(body);
            const errors = Object.fromEntries(["name", "email"]
                .filter(field => !data.get(field))
                .map(field => [field, [`Missing ${field}`]]));
            const failed = Object.keys(errors).length > 0;
            response.writeHead(failed ? 422 : 200, { "Content-Type": "application/json" });
            response.end(JSON.stringify({ errors }));
        });
        // One page of orders, as HTML. It is slow so the loading can be seen.
        middlewares.use("/orders", async (request, response) => {
            const asked = new URL(request.url!, "http://localhost").searchParams;
            const [page, perPage, count] = ["page", "perPage", "count"].map(name => Number(asked.get(name)));
            const first = (page - 1) * perPage + 1;
            const length = Math.max(0, Math.min(perPage, count - first + 1));
            await new Promise(resolve => setTimeout(resolve, 400));
            response.writeHead(200, { "Content-Type": "text/html" });
            response.end(Array.from({ length }, (_, index) => `<li>Order ${1000 + first + index}</li>`).join("\n"));
        });
    },
};
