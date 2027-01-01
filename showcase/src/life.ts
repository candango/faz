import { createSignal } from "solid-js";
import { fazElement } from "../../src";
import "./state";
import { checks, find, wait } from "./checks";

fazElement("life-log", {}, tag => {
    const [seen, setSeen] = createSignal({ setups: 1, inits: 0, starts: 0, stops: 0, ticks: 0 });
    const count = (what: keyof ReturnType<typeof seen>) => setSeen(now => ({ ...now, [what]: now[what] + 1 }));

    tag.addEventListener("faz-init", () => count("inits"));
    tag.repeat(() => count("ticks"), 200);
    tag.whileLive(() => {
        count("starts");
        return () => count("stops");
    });
    return { state: seen };
});

let away: Element | undefined;
document.querySelector("#toggle")!.addEventListener("click", () => {
    if (away) {
        document.querySelector("#stage")!.prepend(away);
        away = undefined;
    } else {
        away = document.querySelector("life-log")!;
        away.remove();
    }
});

const state = (tag: any) => tag.state();

checks([
    {
        do: "Look at the state", expect: "One setup, one init and one start, and ticks goes up",
        run: async stage => {
            const { setups, inits, starts, stops, ticks } = state(find(stage, "life-log"));
            await wait(450);
            return `${setups}${inits}${starts}${stops}` === "1110" && state(find(stage, "life-log")).ticks > ticks;
        },
    },
    {
        do: "Take it out, wait, and put it back", expect: "ticks did not go up while it was out, and stops is 1",
        run: async stage => {
            const tag = find(stage, "life-log");
            tag.remove();
            const { ticks } = state(tag);
            await wait(450);
            const still = state(tag).ticks === ticks && state(tag).stops === 1;
            stage.prepend(tag);
            return still;
        },
    },
    {
        do: "Take it out and put it back", expect: "Two starts, but still one setup and one init, and ticks goes up again",
        run: async stage => {
            const tag = find(stage, "life-log");
            tag.remove();
            stage.prepend(tag);
            await wait();
            const { ticks } = state(tag);
            await wait(450);
            const { setups, inits, starts } = state(tag);
            return `${setups}${inits}${starts}` === "112" && state(tag).ticks > ticks;
        },
    },
]);
