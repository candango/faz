import { createRoot, createEffect } from "solid-js";
import { expect, test } from "vitest";
import { fazElement } from "../src/element";
import { fazPaginator } from "../src/paginator";

test("reads and writes the object it receives", () => {
    const source = { count: 95, page: 12, perPage: 5, perBlock: 10 };
    const paginator = fazPaginator(source);
    expect([paginator.pages, paginator.block, paginator.isLastBlock]).toEqual([19, 2, true]);

    source.perPage = 10;
    expect(paginator.safePage).toBe(10);
    expect(source.page).toBe(12);

    paginator.page = 3;
    expect([source.page, paginator.block, paginator.isFirstBlock]).toEqual([3, 1, true]);
});

test("follows a tag", async () => {
    fazElement("test-pages", {
        count: { type: Number, default: 0 },
        page: { type: Number, default: 1 },
        perPage: { type: Number, default: 10 },
        perBlock: { type: Number, default: 5 },
    }, () => {});
    document.body.innerHTML = `<test-pages count="95"></test-pages>`;
    await Promise.resolve();
    const tag = document.querySelector("test-pages") as any;
    const paginator = fazPaginator(tag);
    const blocks: number[] = [];
    createRoot(() => createEffect(() => { blocks.push(paginator.block); }));

    tag.setAttribute("page", "7");
    expect(blocks.at(-1)).toBe(2);
    paginator.page = 1;
    expect(tag.getAttribute("page")).toBe("1");
});
