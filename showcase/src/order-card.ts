import { fazElement } from "../../src";

// The first example of docs/guide.md.
fazElement("order-card", { total: { type: Number, default: 0 } }, tag => {
    tag.keep(() => {
        const output = tag.querySelector("output");
        if (output) output.textContent = tag.total.toFixed(2);
    });

    tag.addEventListener("click", event => {
        if ((event.target as Element).closest("button")) {
            tag.total += 1;
            tag.emit("change", { total: tag.total });
        }
    });
});
