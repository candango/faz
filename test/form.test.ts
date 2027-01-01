import { createEffect, createRoot } from "solid-js";
import { beforeEach, describe, expect, test } from "vitest";
import { fazForm } from "../src/form";

describe("Test Forms", () => {
    let tag: HTMLElement;

    beforeEach(() => {
        document.body.innerHTML = `
            <test-form><form action="/save" method="post">
                <input name="input1" value="1"/>
                <input name="input2" value="2"/>
            </form></test-form>
        `;
        tag = document.querySelector("test-form")!;
    });

    // The checks of 0.6.1.
    test("Form errors", () => {
        const form = fazForm(tag);
        expect(form.hasErrors()).toBeFalsy();
        form.pushError("field1", "error 1");
        form.pushError("field1", "error 1");
        form.pushError("field1", "error 2");
        form.pushError("field2", "errrr 1");
        expect(form.hasErrors()).toBeTruthy();
        expect(form.hasErrorsFor("field1")).toBeTruthy();
        expect(form.hasErrorsFor("field2")).toBeTruthy();
        expect(form.hasErrorsFor("field3")).toBeFalsy();
        expect(form.getErrorsFor("field1").length).toBe(2);
        expect(form.getErrorsFor("field2").length).toBe(1);
        form.clearErrors();
        expect(form.hasErrors()).toBeFalsy();
        expect(form.form).toBe(document.querySelector("form"));
        expect(form.values).toStrictEqual({ input1: '1', input2: '2' });
    });

    test("reads the form of the page, also when it is replaced", () => {
        const form = fazForm(tag);
        expect([form.action, form.method]).toEqual(["/save", "post"]);

        tag.innerHTML = `<form><input name="other" value="3"></form>`;
        expect([form.action, form.method, form.values]).toEqual([undefined, "get", { other: "3" }]);

        tag.innerHTML = "";
        expect([form.form, form.values]).toEqual([undefined, {}]);
    });

    test("whatever reads the errors follows them", () => {
        const form = fazForm(document.querySelector("form")!);
        const seen: string[] = [];
        createRoot(() => createEffect(() => { seen.push(form.getErrorsFor("input1").join()); }));
        form.pushError("input1", " wrong ");
        form.clearErrorsFor("input1");
        expect(seen).toEqual(["", "wrong", ""]);
    });
});
