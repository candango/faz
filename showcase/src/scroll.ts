import { createSignal } from "solid-js";
import { fazElement, fazPaginator } from "../../src";
import "./state";
import { checks, find, text, wait } from "./checks";

/**
 * A list that brings the next page when its end shows up. The first page is in
 * the HTML, and the server answers the others with more rows.
 */
fazElement("order-scroll", {
    count: { type: Number, default: 0 },
    page: { type: Number, default: 1 },
    perPage: { type: Number, default: 10 },
    perBlock: { type: Number, default: 10 },
}, tag => {
    const paginator = fazPaginator(tag);
    const [failed, setFailed] = createSignal(false);
    const list = tag.querySelector("ul")!;
    const end = tag.querySelector("[data-end]")!;

    tag.keep(() => {
        tag.querySelector("output")!.textContent = `1 to ${paginator.lastRecord} of ${paginator.count}`;
        end.textContent = paginator.isLastPage ? "That is all of them."
            : failed() ? "It did not load. Scroll up and down to try again."
            : "Loading more...";
    });

    let observer: IntersectionObserver | undefined;
    let loading = false;
    const load = async () => {
        if (loading || paginator.isLastPage) return;
        loading = true;
        const next = paginator.safePage + 1;
        try {
            const response = await fetch(`/orders?page=${next}&perPage=${paginator.perPage}&count=${paginator.count}`);
            if (!response.ok) throw new Error(`The server answered ${response.status}`);
            end.insertAdjacentHTML("beforebegin", await response.text());
            paginator.page = next;
            setFailed(false);
            // Looks again, because the end may still be in sight.
            observer?.unobserve(end);
            observer?.observe(end);
        } catch (error) {
            console.error(error);
            setFailed(true);
        } finally {
            loading = false;
        }
    };

    tag.whileLive(() => {
        observer = new IntersectionObserver(entries => {
            if (entries.at(-1)!.isIntersecting) void load();
        }, { root: list });
        observer.observe(end);
        return () => {
            observer?.disconnect();
            observer = undefined;
        };
    });

    return {
        state: () => {
            const { count, page, perPage, pages, lastRecord, isLastPage } = paginator;
            return { count, page, perPage, pages, lastRecord, isLastPage };
        },
    };
});

const rows = (stage: HTMLElement) => stage.querySelectorAll("li:not([data-end])").length;
const down = (stage: HTMLElement) => { const list = find(stage, "ul"); list.scrollTop = list.scrollHeight; };
// Waits for the server, for two seconds at most.
const until = async (happened: () => boolean) => {
    for (let tries = 0; tries < 100 && !happened(); tries += 1) await wait();
    return happened();
};

checks([
    {
        do: "Look at the list before touching it", expect: "Orders 1 to 10 of 45, and it stays like that",
        run: async stage => { await wait(600); return rows(stage) === 10 && text(stage, "output") === "1 to 10 of 45"; },
    },
    {
        do: "Scroll the list down to its end", expect: "Loading more... shows, then there are 20 orders and the tag says page 2",
        run: async stage => {
            down(stage);
            const waiting = text(stage, "[data-end]") === "Loading more..." && rows(stage) === 10;
            return waiting && await until(() => rows(stage) === 20 && text(stage, "output") === "1 to 20 of 45")
                && find(stage, "order-scroll").getAttribute("page") === "2";
        },
    },
    {
        do: "Keep scrolling down", expect: "It stops at 45 orders and says that is all of them",
        run: async stage => {
            for (const total of [20, 30, 40, 45]) {
                down(stage);
                if (!await until(() => rows(stage) === total)) return false;
            }
            down(stage);
            await wait(600);
            return rows(stage) === 45 && text(stage, "[data-end]") === "That is all of them.";
        },
    },
]);
