import { fazElement } from "../src";
import "./pages.js";

fazElement("copy-line", {}, tag => {
    tag.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;
        const code = tag.querySelector("code");
        // The clipboard only exists on https and localhost.
        if (navigator.clipboard) {
            await navigator.clipboard.writeText(code.textContent);
            button.textContent = "Copied";
        } else {
            getSelection().selectAllChildren(code);
            button.textContent = "Ctrl+C";
        }
        setTimeout(() => { button.textContent = "Copy"; }, 2000);
    });
});

// For the examples to paste in the console.
window.fazElement = fazElement;

// Goes around: the system, light, dark. Without a choice the page follows the
// system. The CSS shows the icon, and the head of the page applies the choice
// before the first paint.
fazElement("theme-switch", {}, tag => {
    const next = { light: "dark", dark: undefined };

    tag.addEventListener("click", event => {
        if (!event.target.closest("button")) return;
        const { dataset } = document.documentElement;
        const theme = dataset.theme ? next[dataset.theme] : "light";
        if (theme) {
            dataset.theme = localStorage.theme = theme;
        } else {
            delete dataset.theme;
            localStorage.removeItem("theme");
        }
    });
});
