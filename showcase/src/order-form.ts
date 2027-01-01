import { fazElement, fazForm } from "../../src";

// Sends the form without leaving the page and shows what the server rejected.
fazElement("order-form", {}, tag => {
    const form = fazForm(tag);
    const output = tag.querySelector("output")!;

    tag.keep(() => {
        tag.querySelectorAll<HTMLElement>("[data-error]").forEach(place => {
            place.textContent = form.getErrorsFor(place.dataset.error!).join(", ");
        });
    });

    tag.addEventListener("submit", async event => {
        event.preventDefault();
        const response = await fetch(form.action!, {
            method: form.method,
            body: new URLSearchParams(form.values as Record<string, string>),
        });
        const answer: { errors: Record<string, string[]> } = await response.json();
        form.clearErrors();
        for (const [field, messages] of Object.entries(answer.errors)) {
            messages.forEach(message => form.pushError(field, message));
        }
        output.textContent = response.ok ? "Saved" : "";
    });

    return {
        state: () => ({
            action: form.action,
            method: form.method,
            values: form.values,
            errors: form.errors,
            hasErrors: form.hasErrors(),
        }),
    };
});
