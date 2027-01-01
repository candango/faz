import { fazElement, fazForm } from "../src";
import { save } from "./form-server.js";

fazElement("client-form", {}, tag => {
    const form = fazForm(tag);

    tag.keep(() => {
        for (const place of tag.querySelectorAll("[data-error]")) {
            const errors = form.getErrorsFor(place.dataset.error);
            place.textContent = errors.join(", ");
        }
    });

    tag.addEventListener("input", event => {
        form.clearErrorsFor(event.target.name);
    });

    tag.addEventListener("submit", async event => {
        event.preventDefault();
        form.clearErrors();
        const answer = await save(form);
        for (const [field, messages] of Object.entries(answer.errors)) {
            messages.forEach(message => form.pushError(field, message));
        }
        tag.querySelector("output").textContent = form.hasErrors() ? "" : "Saved.";
    });

    return { fazForm: form };
});
