import type { Plugin } from "vite";

// Answers the form of the showcase the way a backend would.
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
    },
};
