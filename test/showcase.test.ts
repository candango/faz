import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import "../showcase/src/order-card";
import "../showcase/src/order-form";

const tick = () => new Promise(resolve => setTimeout(resolve, 10));
const show = async (page: string) => {
    const html = readFileSync(`showcase/${page}/index.html`, "utf8");
    document.body.innerHTML = new DOMParser().parseFromString(html, "text/html").body.innerHTML;
    await tick();
};

afterEach(() => { vi.unstubAllGlobals(); });

test("the first tag of the guide adds and tells the page", async () => {
    await show("custom");
    const change = vi.fn();
    document.body.addEventListener("faz-change", change, { once: true });
    document.querySelector("button")!.click();
    expect(document.querySelector("output")!.textContent).toBe("43.00");
    expect(change.mock.calls[0][0].detail).toEqual({ total: 43 });
});

test("the form shows the errors of the server, then that it saved", async () => {
    await show("form");
    const answer = (status: number, errors: object) =>
        vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ errors }), { status }));
    const text = () => [...document.querySelectorAll("[data-error]")].map(place => place.textContent);

    answer(422, { name: ["Missing name"], email: ["Missing email"] });
    document.querySelector("button")!.click();
    await tick();
    expect(text()).toEqual(["Missing name", "Missing email"]);

    answer(200, {});
    document.querySelector("button")!.click();
    await tick();
    expect(text()).toEqual(["", ""]);
    expect(document.querySelector("output")!.textContent).toBe("Saved");
});
