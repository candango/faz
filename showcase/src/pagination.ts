import { fazElement, fazPaginator } from "../../src";
import "./state";
import { checks, find, text, type } from "./checks";

fazElement("order-pages", {
    count: { type: Number, default: 0 },
    page: { type: Number, default: 1 },
    perPage: { type: Number, default: 10 },
    perBlock: { type: Number, default: 10 },
}, tag => {
    const paginator = fazPaginator(tag);
    const button = (name: string) => tag.querySelector<HTMLButtonElement>(`[data-go=${name}]`)!;
    const goTo: Record<string, () => number> = {
        first: () => 1,
        previousBlock: () => paginator.blockStart - 1,
        previous: () => paginator.safePage - 1,
        next: () => paginator.safePage + 1,
        nextBlock: () => paginator.blockEnd + 1,
        last: () => paginator.pages,
    };

    tag.keep(() => {
        tag.querySelector("output")!.textContent =
            `${paginator.firstRecord} to ${paginator.lastRecord} of ${paginator.count}`;
        button("first").disabled = button("previous").disabled = paginator.isFirstPage;
        button("last").disabled = button("next").disabled = paginator.isLastPage;
        button("previousBlock").disabled = paginator.isFirstBlock;
        button("nextBlock").disabled = paginator.isLastBlock;
    });

    tag.keep(() => {
        const buttons = (pages: number[]) => pages.map(page =>
            `<button type="button" data-page="${page}"${paginator.isCurrentPage(page) ? ' aria-current="page"' : ""}>${page}</button>`).join(" ");
        tag.querySelector("[data-numbers]")!.innerHTML = buttons(paginator.blockPages);
        tag.querySelector("[data-window]")!.innerHTML = buttons(paginator.window(2));
    });

    tag.keep(() => {
        tag.querySelector("[data-missing]")!.textContent = paginator.outOfRange
            ? `Page ${paginator.page} does not exist. This is page ${paginator.safePage}.` : "";
    });

    tag.keep(() => {
        for (const name of ["count", "perPage", "perBlock"] as const) {
            const field = tag.querySelector<HTMLInputElement>(`[name=${name}]`)!;
            if (field !== document.activeElement) field.value = String(tag[name]);
        }
    });

    tag.addEventListener("click", event => {
        const { go, page } = (event.target as HTMLElement).dataset;
        if (go) paginator.page = goTo[go]();
        else if (page) paginator.page = Number(page);
    });

    tag.addEventListener("input", event => {
        const field = event.target as HTMLInputElement;
        if (field.value && field.validity.valid) {
            tag[field.name as "count" | "perPage" | "perBlock"] = field.valueAsNumber;
        }
    });

    return {
        state: () => {
            const { count, page, perBlock, perPage, safePage, outOfRange, pages, blocks, block, blockPages, blockStart,
                blockEnd, pagesInLastBlock, recordsInLastPage, firstRecord, lastRecord, isFirstPage, isLastPage,
                isFirstBlock, isLastBlock, hasMultiplePages, hasMultipleBlocks } = paginator;
            return { count, page, perBlock, perPage, safePage, outOfRange, pages, blocks, block,
                blockPages: blockPages.join(" "), "window(2)": paginator.window(2).join(" "),
                blockStart, blockEnd, pagesInLastBlock, recordsInLastPage, firstRecord, lastRecord,
                isFirstPage, isLastPage, isFirstBlock, isLastBlock, hasMultiplePages, hasMultipleBlocks };
        },
    };
});

const go = (stage: HTMLElement, name: string) => find(stage, `[data-go=${name}]`).click();
const numbers = (stage: HTMLElement) => [...stage.querySelectorAll("[data-numbers] [data-page]")].map(one => one.textContent).join(" ");
const around = (stage: HTMLElement) => [...stage.querySelectorAll("[data-window] [data-page]")].map(one => one.textContent).join(" ");
const off = (stage: HTMLElement) => [...stage.querySelectorAll<HTMLButtonElement>("[data-go]:disabled")].map(one => one.dataset.go).join(" ");

checks([
    {
        do: "Look at the page before touching it", expect: "Orders 21 to 30 of 95, pages 1 to 5, and 3 is the current one",
        run: stage => text(stage, "output") === "21 to 30 of 95" && numbers(stage) === "1 2 3 4 5" && text(stage, "[aria-current]") === "3",
    },
    {
        do: "Click Next, then 5", expect: "Orders 31 to 40, then 41 to 50",
        run: stage => {
            go(stage, "next");
            const next = text(stage, "output") === "31 to 40 of 95";
            find(stage, "[data-page='5']").click();
            return next && text(stage, "output") === "41 to 50 of 95";
        },
    },
    {
        do: "Click Next block", expect: "Pages 6 to 10, page 6 is the current one, and Next block is off",
        run: stage => { go(stage, "nextBlock"); return numbers(stage) === "6 7 8 9 10" && text(stage, "[aria-current]") === "6" && off(stage) === "nextBlock"; },
    },
    {
        do: "Click Next block, then Previous block", expect: "Back to pages 1 to 5, on page 5",
        run: stage => { go(stage, "nextBlock"); go(stage, "previousBlock"); return numbers(stage) === "1 2 3 4 5" && text(stage, "[aria-current]") === "5"; },
    },
    {
        do: "Click Last", expect: "Orders 91 to 95, and Next, Next block and Last are off",
        run: stage => { go(stage, "last"); return text(stage, "output") === "91 to 95 of 95" && off(stage) === "next nextBlock last"; },
    },
    {
        do: "Click First", expect: "Orders 1 to 10, and First, Previous block and Previous are off",
        run: stage => { go(stage, "first"); return text(stage, "output") === "1 to 10 of 95" && off(stage) === "first previousBlock previous"; },
    },
    {
        do: "Click Last, then type 50 in perPage", expect: "Only 2 pages, and 2 is the current one. The tag still says page 10, which does not exist",
        run: stage => {
            go(stage, "last");
            type(find(stage, "[name=perPage]"), "50");
            return numbers(stage) === "1 2" && text(stage, "[aria-current]") === "2"
                && find(stage, "order-pages").getAttribute("page") === "10"
                && text(stage, "[data-missing]") === "Page 10 does not exist. This is page 2.";
        },
    },
    {
        do: "In the browser tools, change page to 7 on the tag", expect: "Pages 6 to 10, and 7 is the current one",
        run: stage => { find(stage, "order-pages").setAttribute("page", "7"); return numbers(stage) === "6 7 8 9 10" && text(stage, "[aria-current]") === "7"; },
    },
    {
        do: "In the browser tools, change page to 500 on the tag, then click Previous",
        expect: "Orders 91 to 95 and a message that page 500 does not exist. Previous goes to page 9 and the message leaves",
        run: stage => {
            find(stage, "order-pages").setAttribute("page", "500");
            const missing = text(stage, "output") === "91 to 95 of 95" && text(stage, "[data-missing]") === "Page 500 does not exist. This is page 10.";
            go(stage, "previous");
            return missing && text(stage, "[aria-current]") === "9" && text(stage, "[data-missing]") === "";
        },
    },
    {
        do: "Look at Around the current page, click its 5, then First, then Last",
        expect: "It moves with the page: 1 to 5, then 3 to 7, 1 to 5 and 6 to 10. Always 5 buttons",
        run: stage => {
            const seen = [around(stage)];
            find(stage, "[data-window] [data-page='5']").click();
            seen.push(around(stage));
            for (const name of ["first", "last"]) { go(stage, name); seen.push(around(stage)); }
            return seen.join() === "1 2 3 4 5,3 4 5 6 7,1 2 3 4 5,6 7 8 9 10";
        },
    },
]);
