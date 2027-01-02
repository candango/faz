import { createSignal } from "solid-js";
import { fazElement } from "../../src";

/**
 * Shows what an object says, live: <state-of> looks for the closest tag before
 * it that has a state() method.
 */
fazElement("state-of", {}, tag => {
    const panel = document.createElement("pre");
    const [started, setStarted] = createSignal(0);
    const refresh = () => {
        const owner = tag.previousElementSibling as { state?(): object } | null;
        const text = JSON.stringify(owner?.state?.() ?? {}, (_, value) => value ?? null, 2);
        if (panel.textContent !== text) panel.textContent = text;
    };
    tag.keep(() => {
        started();
        refresh();
        if (panel.parentNode !== tag) tag.append(panel);
    });
    // The tag before this one may start later.
    tag.whileLive(() => {
        const again = () => setStarted(count => count + 1);
        document.addEventListener("faz-init", again);
        return () => document.removeEventListener("faz-init", again);
    });
    // Typed values are not signals.
    tag.whileLive(() => {
        document.addEventListener("input", refresh);
        return () => document.removeEventListener("input", refresh);
    });
});
