import "./order-form";
import "./state";
import { checks, find, text, type, wait } from "./checks";

const send = async (stage: HTMLElement) => { find(stage, "form button").click(); await wait(150); };
const errors = (stage: HTMLElement) => [text(stage, "[data-error=name]"), text(stage, "[data-error=email]")].join("|");

checks([
    {
        do: "Click Save with the fields empty", expect: "Missing name and Missing email show, and nothing moves",
        run: async stage => {
            const height = find(stage, "order-form").offsetHeight;
            await send(stage);
            return errors(stage) === "Missing name|Missing email" && find(stage, "order-form").offsetHeight === height;
        },
    },
    {
        do: "Fill only the name and click Save", expect: "Only Missing email shows",
        run: async stage => { type(find(stage, "[name=name]"), "Ana"); await send(stage); return errors(stage) === "|Missing email"; },
    },
    {
        do: "Click Save twice with the fields empty", expect: "Each message shows once",
        run: async stage => { await send(stage); await send(stage); return errors(stage) === "Missing name|Missing email"; },
    },
    {
        do: "Fill both and click Save", expect: "No message, and Saved shows",
        run: async stage => {
            type(find(stage, "[name=name]"), "Ana");
            type(find(stage, "[name=email]"), "ana@example.com");
            await send(stage);
            return errors(stage) === "|" && text(stage, "output") === "Saved";
        },
    },
    {
        do: "Type in a field and look at the state below", expect: "values follows what is typed",
        run: stage => { type(find(stage, "[name=name]"), "Bia"); return text(stage, "state-of pre")!.includes('"name": "Bia"'); },
    },
]);
