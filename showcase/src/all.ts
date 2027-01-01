// Opens every page with #run in a frame and shows its result. With #run in the
// address it starts by itself. The total is in data-checks of <html>.
const results = [...document.querySelectorAll<HTMLElement>("[data-page]")];

async function run(place: HTMLElement): Promise<[number, number]> {
    const frame = Object.assign(document.createElement("iframe"), {
        src: `/${place.dataset.page}/#run`, title: `Steps of ${place.dataset.page}`, className: "runner",
    });
    place.textContent = "Running";
    place.parentElement!.className = "";
    document.body.append(frame);
    let result: string | undefined;
    for (let tries = 0; tries < 150 && !result; tries += 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
        result = frame.contentDocument?.documentElement?.dataset.checks;
    }
    frame.remove();
    const [passed, total] = (result ?? "0/1").split("/").map(Number);
    place.textContent = result ?? "No answer";
    place.parentElement!.className = passed === total ? "passed" : "failed";
    return [passed, total];
}

async function runAll() {
    delete document.documentElement.dataset.checks;
    const all = await Promise.all(results.map(run));
    const sum = (index: 0 | 1) => all.reduce((total, one) => total + one[index], 0);
    document.querySelector("#total")!.textContent = `${sum(0)}/${sum(1)} passed`;
    document.documentElement.dataset.checks = `${sum(0)}/${sum(1)}`;
}

document.querySelector("#run")!.addEventListener("click", runAll);
if (location.hash === "#run") void runAll();
