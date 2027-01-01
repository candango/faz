import { createSignal } from "solid-js";
import { fazElement } from "../src";
import "./form.js";
import "./page.js";

// Shows the state of the form named in for.
fazElement("form-debug", { for: { type: String } }, tag => {
    const [typed, setTyped] = createSignal(undefined, { equals: false });
    const owner = document.getElementById(tag.for);
    const show = value => JSON.stringify(value, null, 2).replace(/\n/g, "\n  ");

    owner.addEventListener("input", () => setTyped());

    tag.keep(() => {
        typed();
        const { action, method, values, errors } = owner.fazForm;
        const text = [
            `action       ${action}`,
            `method       ${method}`,
            `hasErrors()  ${owner.fazForm.hasErrors()}`,
            `values  ${show(values)}`,
            `errors  ${show(errors)}`,
        ].join("\n");
        const panel = tag.querySelector("pre");
        if (panel.textContent !== text) panel.textContent = text;
    });
});
