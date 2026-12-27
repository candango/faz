import { createEffect, createRoot } from "solid-js";
import { expect, test } from "vitest";
import { fazErrors } from "../src/errors";

test("keeps the messages of each field once", () => {
    const errors = fazErrors();
    const seen: boolean[] = [];
    const dispose = createRoot(dispose => {
        createEffect(() => seen.push(errors.any));
        return dispose;
    });
    errors.add("email", "missing");
    errors.add("email", " missing ");
    errors.add("email", "too short");
    errors.add("name", "");
    expect([errors.of("email"), errors.of("name")]).toEqual([["missing", "too short"], []]);

    errors.add("name", "missing");
    errors.clear("email");
    expect([errors.of("email"), errors.any]).toEqual([[], true]);
    errors.clear();
    expect(errors.any).toBe(false);
    expect([seen[0], seen.at(-1)]).toEqual([false, false]);
    dispose();
});
