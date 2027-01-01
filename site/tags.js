import { fazElement } from "../src";

const attrs = { total: { type: Number, default: 0 } };

fazElement("order-card", attrs, tag => {
    tag.keep(() => {
        const output = tag.querySelector("output");
        output.textContent = tag.total.toFixed(2);
    });

    tag.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (button) tag.total += 1;
    });
});
