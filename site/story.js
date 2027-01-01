import { fazElement } from "../src";
import "./page.js";

/**
 * Replays how a script arrives on a page that is already painted. The markup
 * comes from the template inside the tag. With wrap, the script takes the
 * content out and builds its own around it, as Faz did until 0.6.
 */
fazElement("paint-replay", { wrap: { type: Boolean, default: false } }, tag => {
    const place = tag.querySelector("[data-place]");
    const status = tag.querySelector("output");
    let timer;

    const arrive = () => {
        if (tag.wrap) {
            const built = Object.assign(document.createElement("div"), { className: "built" });
            built.append(...place.childNodes);
            place.append(built);
        }
        status.textContent = tag.wrap ? "Script here. Built it again." : "Script here. Nothing moved.";
    };

    document.addEventListener("faz-replay", () => {
        clearTimeout(timer);
        place.replaceChildren(tag.querySelector("template").content.cloneNode(true));
        status.textContent = "Painted. Waiting for the script.";
        timer = setTimeout(arrive, 900);
    });
});

fazElement("replay-button", {}, tag => {
    tag.addEventListener("click", () => tag.emit("replay"));
});
