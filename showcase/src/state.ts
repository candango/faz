import { fazElement } from "../../src";

/**
 * Shows what an object says, live: <state-of> looks for the closest tag before
 * it that has a state() method.
 */
fazElement("state-of", {}, tag => {
    const panel = document.createElement("pre");
    const refresh = () => {
        const owner = tag.previousElementSibling as { state?(): object } | null;
        const text = JSON.stringify(owner?.state?.() ?? {}, (_, value) => value ?? null, 2);
        if (panel.textContent !== text) panel.textContent = text;
    };
    tag.keep(() => {
        refresh();
        if (panel.parentNode !== tag) tag.append(panel);
    });
    // Typed values are not signals.
    tag.whileLive(() => {
        document.addEventListener("input", refresh);
        return () => document.removeEventListener("input", refresh);
    });
});
