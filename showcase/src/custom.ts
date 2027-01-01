import "./order-card";
import { checks, find, text, wait } from "./checks";

checks([
    {
        do: "Click Add one", expect: "The total goes from 42.00 to 43.00",
        run: stage => { find(stage, "button").click(); return text(stage, "output") === "43.00"; },
    },
    {
        do: "In the browser tools, change total to 10 on the tag", expect: "The total shows 10.00",
        run: stage => { find(stage, "order-card").setAttribute("total", "10"); return text(stage, "output") === "10.00"; },
    },
    {
        do: "Click Swap the content, then the new button", expect: "The total is kept, then goes up by one",
        run: async stage => {
            find(document.body, "#swap").click();
            await wait();
            const kept = text(stage, "output") === "42.00";
            find(stage, "order-card button").click();
            return kept && text(stage, "output") === "43.00";
        },
    },
    {
        do: "Click Take it out and back", expect: "The card is still there and Add one still works once",
        run: async stage => {
            find(document.body, "#move").click();
            await wait();
            find(stage, "order-card button").click();
            return text(stage, "output") === "43.00";
        },
    },
]);

// What a server or a script of the page may do to the tag.
document.querySelector("#swap")!.addEventListener("click", () => {
    document.querySelector("order-card")!.innerHTML = "New from the server: <output></output> <button>Add another</button>";
});
document.querySelector("#move")!.addEventListener("click", () => {
    const card = document.querySelector("order-card")!;
    const place = card.parentElement!;
    card.remove();
    place.append(card);
});
