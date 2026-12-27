import { createEffect, createRoot } from "solid-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fazElement } from "../src/element";
import type { FazElement } from "../src/element";

const attrs = {
    active: { type: Boolean, default: false },
    label: { type: String, default: "none" },
    link: { type: String },
    maxItems: { type: Number, default: 10 },
    data: { type: JSON },
    kind: { type: (text: string) => text.toLowerCase() },
    value: { type: String, default: "", reflect: false },
};
type Box = FazElement<typeof attrs, { hello(): string }>;

const log: string[] = [];
let setups = 0;
fazElement("faz-box", attrs, tag => {
    setups++;
    tag.keep(() => {
        log.push(`keep ${tag.id}`);
        tag.setAttribute("role", tag.active ? "on" : "off");
        if (!tag.querySelector(":scope > i")) tag.append(document.createElement("i"));
    });
    tag.whileLive(() => {
        log.push(`start ${tag.id}`);
        return () => log.push(`stop ${tag.id}`);
    });
    tag.addEventListener("click", () => tag.emit("change", { id: tag.id }));
    return { hello: () => `hello from ${tag.id}` };
});
fazElement("faz-plain", {}, () => {});

const tick = () => new Promise(resolve => setTimeout(resolve, 10));
const box = (id: string) => document.getElementById(id) as Box;
const show = async (html: string) => {
    document.body.innerHTML = html;
    await tick();
};

beforeEach(() => {
    document.body.innerHTML = "";
    log.length = 0;
    setups = 0;
});

describe("content", () => {
    test("never moves children, at any depth", async () => {
        const removed: Node[] = [];
        const observer = new MutationObserver(records => {
            records.forEach(record => removed.push(...record.removedNodes));
        });
        observer.observe(document.body, { childList: true, subtree: true });
        await show(`<faz-plain id="a">one<p>two</p><faz-plain id="b"><faz-plain>deep</faz-plain></faz-plain></faz-plain>`);
        observer.disconnect();
        expect(removed).toEqual([]);
        expect(document.body.innerHTML).toBe(`<faz-plain id="a">one<p>two</p><faz-plain id="b"><faz-plain>deep</faz-plain></faz-plain></faz-plain>`);
    });

    test("survives a move without repeating setup", async () => {
        await show(`<faz-box id="a">text</faz-box><p></p>`);
        document.querySelector("p")!.append(box("a"));
        await tick();
        expect([setups, box("a").textContent]).toEqual([1, "text"]);
        expect(log.filter(line => !line.startsWith("keep"))).toEqual(["start a", "stop a", "start a"]);
        const heard = vi.fn();
        document.body.addEventListener("faz-change", heard, { once: true });
        box("a").click();
        expect(heard).toHaveBeenCalledTimes(1);
    });

    test("waits when it leaves the page before it is ready", async () => {
        document.body.innerHTML = `<faz-box id="a"></faz-box>`;
        const tag = box("a");
        tag.remove();
        await tick();
        expect(setups).toBe(0);
        document.body.append(tag);
        await tick();
        expect(setups).toBe(1);
    });
});

describe("attributes", () => {
    test("become typed properties", async () => {
        await show(`<faz-box id="a" active label="x" max-items="3" data='{"a":[1]}' kind="Big" value="v"></faz-box>`);
        const tag = box("a");
        expect([tag.active, tag.label, tag.maxItems, tag.kind, tag.value]).toEqual([true, "x", 3, "big", "v"]);
        expect(tag.data).toEqual({ a: [1] });
        expect(tag.getAttribute("kind")).toBe("Big");
    });

    test("use defaults without writing them", async () => {
        await show(`<faz-box id="a"></faz-box>`);
        const tag = box("a");
        expect([tag.label, tag.maxItems, tag.active, tag.link]).toEqual(["none", 10, false, undefined]);
        expect(tag.getAttributeNames().sort()).toEqual(["id", "role"]);
    });

    test("follow the property and the page, both ways", async () => {
        await show(`<faz-box id="a" active="false"></faz-box>`);
        const tag = box("a");
        const seen: boolean[] = [];
        const dispose = createRoot(dispose => {
            createEffect(() => seen.push(tag.active));
            return dispose;
        });
        expect([tag.active, tag.getAttribute("active")]).toEqual([false, "false"]);
        tag.active = true;
        expect(tag.getAttribute("active")).toBe("");
        tag.removeAttribute("active");
        tag.setAttribute("active", "true");
        expect(seen).toEqual([false, true, false, true]);

        tag.maxItems = 5;
        tag.link = "/x";
        tag.value = "typed";
        expect([tag.getAttribute("max-items"), tag.getAttribute("link"), tag.hasAttribute("value")])
            .toEqual(["5", "/x", false]);
        tag.link = undefined;
        expect(tag.hasAttribute("link")).toBe(false);
        dispose();
    });

    test("are written before whatever reacts to the property", async () => {
        await show(`<faz-box id="a"></faz-box>`);
        const seen: boolean[] = [];
        const dispose = createRoot(dispose => {
            createEffect(() => { if (box("a").active) seen.push(box("a").hasAttribute("active")); });
            return dispose;
        });
        box("a").active = true;
        expect(seen).toEqual([true]);
        dispose();
    });

    test("accept values set before the tag enters the page", async () => {
        const tag = document.createElement("faz-box") as Box;
        tag.label = "early";
        tag.setAttribute("max-items", "7");
        expect(tag.hasAttribute("label")).toBe(false);
        document.body.append(tag);
        await tick();
        expect([tag.label, tag.getAttribute("label"), tag.maxItems]).toEqual(["early", "early", 7]);
    });

    test("accept values set before the tag is defined", async () => {
        document.body.innerHTML = `<faz-late total="1"></faz-late>`;
        const tag = document.querySelector("faz-late") as any;
        tag.total = 5;
        fazElement("faz-late", { total: { type: Number, default: 0 } }, () => {});
        await tick();
        expect([tag.total, tag.getAttribute("total")]).toEqual([5, "5"]);
        tag.setAttribute("total", "6");
        expect(tag.total).toBe(6);
    });

    test("warn once about what cannot be read, and about native names", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        await show(`<faz-box id="a" max-items="many" data="{oops"></faz-box>`);
        expect([box("a").maxItems, box("a").data, warn.mock.calls.length]).toEqual([10, undefined, 2]);
        fazElement("faz-titled", { title: { type: String } }, () => {});
        expect(warn.mock.calls[2][0]).toContain("title");
        warn.mockRestore();
    });
});

describe("additions", () => {
    test("come back after an outside edit, without disturbing nested tags", async () => {
        await show(`<faz-box id="a" active><faz-box id="b"></faz-box></faz-box>`);
        log.length = 0;
        box("a").removeAttribute("role");
        box("a").querySelector(":scope > i")!.remove();
        await tick();
        expect(box("a").getAttribute("role")).toBe("on");
        expect(box("a").querySelectorAll(":scope > i").length).toBe(1);
        expect(log).toEqual(["keep a"]);
    });

    test("come back after an edit made while out of the page", async () => {
        await show(`<faz-box id="a"></faz-box>`);
        const tag = box("a");
        tag.remove();
        tag.removeAttribute("role");
        document.body.append(tag);
        await tick();
        expect(tag.getAttribute("role")).toBe("off");
    });
});

describe("talking to the page", () => {
    test("announces faz-init once, with the methods in place", async () => {
        const said: string[] = [];
        const listen = (event: Event) => said.push((event.target as Box).hello?.());
        document.addEventListener("faz-init", listen);
        await show(`<faz-box id="a"></faz-box>`);
        document.body.insertAdjacentHTML("beforeend", `<faz-box id="b"></faz-box>`);
        document.body.append(box("a"));
        await tick();
        document.removeEventListener("faz-init", listen);
        expect(said).toEqual(["hello from a", "hello from b"]);
    });
});

describe("repeat", () => {
    test("runs on entering, at each interval, and only while in the page", async () => {
        vi.useFakeTimers();
        try {
            const refresh = vi.fn();
            fazElement("faz-clock", {}, tag => { tag.repeat(refresh, 60_000); });
            const clock = document.createElement("faz-clock");
            document.body.append(clock);
            await Promise.resolve();
            expect(refresh).toHaveBeenCalledTimes(1);
            vi.advanceTimersByTime(120_000);
            expect(refresh).toHaveBeenCalledTimes(3);

            clock.remove();
            expect(vi.getTimerCount()).toBe(0);
            vi.advanceTimersByTime(120_000);
            expect(refresh).toHaveBeenCalledTimes(3);

            document.body.append(clock);
            await Promise.resolve();
            expect(refresh).toHaveBeenCalledTimes(4);
            expect(vi.getTimerCount()).toBe(1);
        } finally {
            vi.useRealTimers();
        }
    });
});
