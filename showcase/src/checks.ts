/**
 * The steps of a page, to do by hand or to run at once.
 *
 * Each step starts from the HTML that the server sent, so the order does not
 * matter. With #run in the address the page runs all of them as it opens. The
 * result is in data-checks of <html>, as "5/5", for tools that open the page.
 */
export interface Check {
    // What to do by hand.
    do: string;
    // What must happen.
    expect: string;
    // Does it, and tells whether it happened.
    run(stage: HTMLElement): boolean | Promise<boolean>;
}

export const wait = (milliseconds = 20) => new Promise(resolve => setTimeout(resolve, milliseconds));

export const find = <T extends HTMLElement = any>(stage: HTMLElement, selector: string) =>
    stage.querySelector<T>(selector)!;

export const text = (stage: HTMLElement, selector: string) =>
    stage.querySelector(selector)?.textContent?.trim();

// Types as a person would, so whatever listens to the field knows.
export function type(field: HTMLInputElement, value: string) {
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
}

export async function checks(list: Check[]) {
    const stage = document.querySelector<HTMLElement>("#stage")!;
    const place = document.querySelector<HTMLElement>("#checks")!;
    const original = stage.innerHTML;

    const reset = async () => {
        stage.innerHTML = original;
        await wait();
    };

    place.innerHTML = `
        <h2>Steps</h2>
        <p>Do them by hand and mark each one, or run them.</p>
        <p><button type="button" data-run>Run all</button> <button type="button" data-reset>Start over</button> <output></output></p>
        <table><thead><tr><th>By hand</th><th>Do</th><th>Expect</th><th>Run</th></tr></thead><tbody></tbody></table>`;

    const rows = list.map((check, index) => {
        const row = place.querySelector("tbody")!.insertRow();
        const mark = Object.assign(document.createElement("input"), { type: "checkbox", ariaLabel: `Step ${index + 1} works` });
        row.insertCell().append(mark);
        row.insertCell().textContent = check.do;
        row.insertCell().textContent = check.expect;
        const result = row.insertCell();
        const button = Object.assign(document.createElement("button"), { type: "button", textContent: "Run" });
        result.append(button);

        const run = async () => {
            await reset();
            let failure: unknown;
            const passed = await Promise.resolve().then(() => check.run(stage))
                .catch(error => { failure = error; return false; });
            if (failure) console.error(check.do, failure);
            row.className = passed ? "passed" : "failed";
            button.textContent = passed ? "Passed" : "Failed";
            return passed;
        };
        button.addEventListener("click", run);
        return run;
    });

    const runAll = async () => {
        let passed = 0;
        for (const run of rows) if (await run()) passed += 1;
        const result = `${passed}/${rows.length}`;
        place.querySelector("output")!.textContent = `${result} passed`;
        await reset();
        document.documentElement.dataset.checks = result;
    };

    place.querySelector("[data-run]")!.addEventListener("click", runAll);
    place.querySelector("[data-reset]")!.addEventListener("click", reset);
    if (location.hash === "#run") {
        await wait();
        await runAll();
    }
}
