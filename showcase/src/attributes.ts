import { fazElement } from "../../src";
import "./state";
import { checks, find } from "./checks";

fazElement("type-table", {
    count: { type: Number, default: 0 },
    open: { type: Boolean, default: false },
    price: { type: Number, default: 9 },
    list: { type: JSON, default: [] },
    kind: { type: (text: string) => text.toLowerCase(), default: "small" },
    maxItems: { type: Number, default: 10 },
    start: { type: String, default: "", reflect: false },
}, tag => ({
    state: () => {
        const { count, open, price, list, kind, maxItems, start } = tag;
        return { count, open, price, list, kind, maxItems, start };
    },
}));

const table = (stage: HTMLElement) => find(stage, "type-table");

checks([
    {
        do: "Look at the state", expect: "count 3, open true, list [1, 2], kind big",
        run: stage => { const { count, open, list, kind } = table(stage); return JSON.stringify([count, open, list, kind]) === '[3,true,[1,2],"big"]'; },
    },
    {
        do: "Look at price, which the page wrote as abc", expect: "The default, 9, and a warning in the console",
        run: stage => table(stage).price === 9,
    },
    {
        do: "t.count = 5", expect: "The attribute count becomes 5",
        run: stage => { table(stage).count = 5; return table(stage).getAttribute("count") === "5"; },
    },
    {
        do: "t.open = false", expect: "The attribute open goes away",
        run: stage => { table(stage).open = false; return !table(stage).hasAttribute("open"); },
    },
    {
        do: "In the browser tools, write max-items=\"20\" on the tag", expect: "maxItems becomes 20",
        run: stage => { table(stage).setAttribute("max-items", "20"); return table(stage).maxItems === 20; },
    },
    {
        do: "In the browser tools, remove count", expect: "count goes back to the default, 0",
        run: stage => { table(stage).removeAttribute("count"); return table(stage).count === 0; },
    },
    {
        do: "t.start = \"now\"", expect: "The state changes, and no attribute start shows",
        run: stage => { table(stage).start = "now"; return table(stage).start === "now" && !table(stage).hasAttribute("start"); },
    },
]);
