import { fazElement, fazErrors } from "../../src";

// Sends the form without leaving the page and shows what the server rejected.
fazElement("order-form", {}, tag => {
    const errors = fazErrors();
    const form = tag.querySelector("form")!;
    const output = tag.querySelector("output")!;

    tag.keep(() => {
        tag.querySelectorAll<HTMLElement>("[data-error]").forEach(place => {
            place.textContent = errors.of(place.dataset.error!).join(", ");
        });
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const response = await fetch(form.action, {
            method: form.method,
            body: new URLSearchParams(new FormData(form) as unknown as Record<string, string>),
        });
        const answer: { errors: Record<string, string[]> } = await response.json();
        errors.clear();
        for (const [field, messages] of Object.entries(answer.errors)) {
            messages.forEach(message => errors.add(field, message));
        }
        output.textContent = response.ok ? "Saved" : "";
    });
});
