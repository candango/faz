// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import type { Plugin } from "esbuild";
import { afterAll, beforeAll, expect, test } from "vitest";
import { singleSolid } from "../esbuild.mjs";

// A downstream project with its own solid-js, bundling the local Faz source.
let project: string;

beforeAll(async () => {
    project = await mkdtemp(join(tmpdir(), "faz-single-solid-"));
    const solid = join(project, "node_modules/solid-js");
    await mkdir(solid, { recursive: true });
    await writeFile(join(solid, "package.json"), `{"name":"solid-js","main":"index.js"}`);
    await writeFile(join(solid, "index.js"), `export const createSignal = "downstream copy";`);
    await writeFile(join(project, "entry.js"), `
        import { createSignal } from "solid-js";
        import { bindReactive } from ${JSON.stringify(resolve("src/reactivity.ts"))};
        console.log(createSignal, bindReactive);
    `);
});

afterAll(() => rm(project, { recursive: true, force: true }));

async function bundle(plugins: Plugin[]) {
    const result = await build({
        absWorkingDir: project,
        entryPoints: ["entry.js"],
        bundle: true,
        format: "esm",
        plugins,
        treeShaking: false,
        write: false,
    });
    return result.outputFiles[0].text;
}

test("a linked Faz brings a second solid-js without the plugin", async () => {
    expect(await bundle([])).toContain("downstream copy");
});

test("singleSolid leaves only the copy Faz uses", async () => {
    const output = await bundle([singleSolid]);
    expect(output).not.toContain("downstream copy");
    expect(output.match(/function createSignal\(/g)).toHaveLength(1);
});
