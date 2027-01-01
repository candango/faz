import { fazElement, fazPaginator } from "../src";

const attrs = {
    count: { type: Number, default: 0 },
    page: { type: Number, default: 1 },
    perPage: { type: Number, default: 10 },
    perBlock: { type: Number, default: 5 },
    // Shows the state of the tag below it.
    debug: { type: Boolean, default: false },
};

/**
 * Pagination over the markup of the page. A field inside it, named after an
 * attribute, changes that attribute.
 */
fazElement("order-pages", attrs, tag => {
    const paginator = fazPaginator(tag);
    const find = name => tag.querySelector(`[data-${name}]`);

    const goTo = {
        first: () => 1,
        "previous-block": () => paginator.blockStart - 1,
        previous: () => paginator.safePage - 1,
        next: () => paginator.safePage + 1,
        "next-block": () => paginator.blockEnd + 1,
        last: () => paginator.pages,
    };

    const go = page => {
        tag.page = page;
        tag.emit("change", { page });
    };

    tag.keep(() => {
        const { hasMultiplePages, hasMultipleBlocks, isFirstPage, isLastPage } = paginator;
        find("first").hidden = find("previous").hidden = !hasMultiplePages || isFirstPage;
        find("previous-block").hidden = paginator.isFirstBlock;
        find("next").hidden = !hasMultiplePages;
        find("next-block").hidden = paginator.isLastBlock;
        find("last").hidden = !hasMultipleBlocks;
        find("next").disabled = find("last").disabled = isLastPage;
        write(find("previous-block"), `Previous ${tag.perBlock}`);
        write(find("next-block"), `Next ${tag.perBlock}`);
        write(find("records"),
            `${paginator.firstRecord} to ${paginator.lastRecord} of ${tag.count}`);
    });

    // A field follows its attribute, except while it is being typed.
    tag.keep(() => tag.querySelectorAll("[name]").forEach(field => {
        const value = tag[field.name];
        if (field.type === "checkbox") field.checked = value;
        else if (field !== document.activeElement) field.value = value;
    }));

    // Buttons are reused, so the one with the focus stays in the page.
    tag.keep(() => {
        const place = find("numbers");
        const pages = paginator.blockPages;
        while (place.children.length > pages.length) place.lastElementChild.remove();
        while (place.children.length < pages.length) {
            place.append(Object.assign(document.createElement("button"), { type: "button" }));
        }
        pages.forEach((page, index) => {
            const button = place.children[index];
            write(button, String(page));
            button.ariaCurrent = paginator.isCurrentPage(page) ? "page" : null;
        });
    });

    tag.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;
        const name = Object.keys(goTo).find(name => find(name) === button);
        if (name) go(goTo[name]());
        else if (find("numbers").contains(button)) go(Number(button.textContent));
    });

    tag.addEventListener("input", ({ target }) => {
        if (target.type === "checkbox") tag[target.name] = target.checked;
        else if (target.validity.valid && target.value) tag[target.name] = target.valueAsNumber;
    });

    addDebug(tag, paginator);
});

// The same information as the debug panel of faz-bs-pagination.
function addDebug(tag, paginator) {
    const panel = Object.assign(document.createElement("pre"), { tabIndex: 0, ariaLabel: "State of the pagination" });

    tag.keep(() => {
        if (!tag.debug) {
            panel.remove();
            return;
        }
        write(panel, [
            ...lines("Records", {
                "Records": paginator.count,
                "Current first record": paginator.firstRecord,
                "Current last record": paginator.lastRecord,
            }),
            ...lines("Pages", {
                "Pages": paginator.pages,
                "Current page": paginator.safePage,
                "First page of block": paginator.blockStart,
                "Last page of block": paginator.blockEnd,
                "Records per page": paginator.perPage,
                "Records in last page": paginator.recordsInLastPage,
                "Is first page": paginator.isFirstPage,
                "Is last page": paginator.isLastPage,
            }),
            ...lines("Blocks", {
                "Blocks": paginator.blocks,
                "Current block": paginator.block,
                "Pages per block": paginator.perBlock,
                "Pages in last block": paginator.pagesInLastBlock,
                "Is last block": paginator.isLastBlock,
                "Has multiple blocks": paginator.hasMultipleBlocks,
            }),
        ].join("\n"));
        if (panel.parentNode !== tag) tag.append(panel);
    });
}

function lines(title, values) {
    return [title, ...Object.entries(values).map(([name, value]) => `  ${name.padEnd(22)}${value}`)];
}

function write(element, text) {
    if (element.textContent !== text) element.textContent = text;
}
