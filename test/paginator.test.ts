import { expect, test } from "vitest";
import { fazPaginator } from "../src/paginator";

test("counts pages, blocks and records", () => {
    const source = { count: 95, page: 12, perPage: 5, perBlock: 10 };
    const paginator = fazPaginator(source);
    expect([paginator.pages, paginator.current, paginator.isFirst, paginator.isLast])
        .toEqual([19, 12, false, false]);
    expect(paginator.blockPages).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19]);
    expect([paginator.firstRecord, paginator.lastRecord]).toEqual([56, 60]);

    source.page = 1;
    expect([paginator.isFirst, paginator.lastOfBlock]).toEqual([true, 10]);
});

test("stays in range without changing the source", () => {
    const source = { count: 0, page: 7, perPage: 10, perBlock: 10 };
    const paginator = fazPaginator(source);
    expect([paginator.current, paginator.pages, paginator.blockPages]).toEqual([1, 1, [1]]);
    expect([paginator.firstRecord, paginator.lastRecord]).toEqual([0, 0]);
    expect(source.page).toBe(7);
});

test("handles full pages and uneven blocks", () => {
    const full = fazPaginator({ count: 100, page: 10, perPage: 10, perBlock: 10 });
    expect([full.pages, full.isLast, full.lastRecord]).toEqual([10, true, 100]);

    const uneven = fazPaginator({ count: 340, page: 20, perPage: 10, perBlock: 7 });
    expect(uneven.blockPages).toEqual([15, 16, 17, 18, 19, 20, 21]);
});
