
import { bindReactive } from "./reactivity";

/** The four values that a paginator reads and writes. */
export interface FazPaginatorSource {
    // Number of total records/items
    count: number;
    // Current page number
    page: number;
    // Number of pages per block
    perBlock: number;
    // Number of records per page
    perPage: number;
}

/**
 * Makes a pagination utility built on Solid.js reactive primitives.
 * It manages page, block, and record calculations for paginated collections,
 * offering helpers for navigation, state, and boundary conditions.
 *
 *   const paginator = fazPaginator(tag);
 *
 * With a source, such as a tag, the four values live there. Without one the
 * paginator keeps its own.
 */
export function fazPaginator(source: FazPaginatorSource = ownValues()) {
    const paginator = {
        /** Number of total records/items. */
        get count(): number { return source.count; },
        set count(value: number) { source.count = value; },
        /** Current page number, as it was set. See safePage. */
        get page(): number { return source.page; },
        set page(value: number) { source.page = value; },
        /** Number of pages per block. */
        get perBlock(): number { return source.perBlock; },
        set perBlock(value: number) { source.perBlock = value; },
        /** Number of records per page. */
        get perPage(): number { return source.perPage; },
        set perPage(value: number) { source.perPage = value; },

        /**
         * Returns the total number of blocks needed for the current settings.
         */
        get blocks(): number {
            const blocksFloor = Math.floor(paginator.pages / paginator.perBlock);
            const reminder = paginator.pages % paginator.perBlock > 0 ? 1 : 0;
            return blocksFloor + reminder;
        },

        /**
         * Returns the total number of pages based on count and perPage.
         */
        get pages(): number {
            if (paginator.count === 0) {
                return 1;
            }
            const pagesFloor = Math.floor(paginator.count / paginator.perPage);
            let remainder = paginator.count % paginator.perPage;
            remainder = remainder > 0 ? 1 : 0;
            return pagesFloor + remainder;
        },

        /**
         * Returns a 'safe' current page value, always in the valid range.
         * The page itself stays as it was set. See outOfRange.
         */
        get safePage(): number {
            if (paginator.page < 1) {
                return 1;
            }
            if (paginator.pages < paginator.page) {
                return paginator.pages;
            }
            return paginator.page;
        },

        /**
         * Does the page, as it was set, not exist?
         */
        get outOfRange(): boolean {
            return paginator.page < 1 || paginator.pages < paginator.page;
        },

        /**
         * Returns the current block number (1-based) for the current page.
         */
        get block(): number {
            if (paginator.safePage <= paginator.perBlock) {
                return 1;
            }
            const currentBlockFloor = Math.floor(paginator.safePage / paginator.perBlock);
            const remainder = paginator.safePage % paginator.perBlock;
            const addRemainder = remainder > 0 ? 1 : 0;
            return currentBlockFloor + addRemainder;
        },

        /**
         * Returns the first page number in the current block.
         */
        get blockStart(): number {
            return (paginator.block * paginator.perBlock) - paginator.perBlock + 1;
        },

        /**
         * Returns the last page number in the current block.
         * Handles the last block which may have fewer pages.
         */
        get blockEnd(): number {
            if (paginator.isLastBlock) {
                return paginator.blockStart + paginator.pagesInLastBlock - 1;
            }
            return paginator.block * paginator.perBlock;
        },

        /**
         * Returns the number of pages in the last block.
         */
        get pagesInLastBlock(): number {
            let lastBlockRemainder = paginator.pages % paginator.perBlock;
            return lastBlockRemainder > 0 ? lastBlockRemainder : paginator.perBlock;
        },

        /**
         * Returns an array of page numbers in the current block.
         */
        get blockPages(): number[] {
            let pages = paginator.isLastBlock ? paginator.pagesInLastBlock : paginator.perBlock;
            return Array(pages).fill(undefined).map((_, i) => i + paginator.blockStart);
        },

        /**
         * Returns the current page with the pages around it. Near the ends it
         * is filled from the other side, so the length stays the same unless
         * there are fewer pages than that.
         *
         *   paginator.window(2); // on page 7 of 10: [5, 6, 7, 8, 9]
         *                        // on page 1 of 10: [1, 2, 3, 4, 5]
         *
         * Call it on the paginator. const { window } = paginator would hide
         * the window of the browser.
         * @param size How many pages on each side
         */
        window(size: number): number[] {
            const length = Math.min(size * 2 + 1, paginator.pages);
            const lastStart = paginator.pages - length + 1;
            const start = Math.min(Math.max(paginator.safePage - size, 1), lastStart);
            return Array(length).fill(undefined).map((_, i) => i + start);
        },

        /**
         * Checks if a given page is the current page.
         * @param page Page number to check
         */
        isCurrentPage(page: number): boolean {
            return page === paginator.safePage;
        },

        /**
         * Is the current page the first page?
         */
        get isFirstPage(): boolean {
            return paginator.safePage === 1
        },

        /**
         * Is the current block the first block?
         */
        get isFirstBlock(): boolean {
            return paginator.block === 1;
        },

        /**
         * Is the current page the last page?
         */
        get isLastPage(): boolean {
            return paginator.safePage >= paginator.pages;
        },

        /**
         * Is the current block the last block?
         */
        get isLastBlock(): boolean {
            return paginator.block >= paginator.blocks;
        },

        /**
         * Does the pagination have multiple pages?
         */
        get hasMultiplePages(): boolean {
            return paginator.pages > 1;
        },

        /**
         * Does the pagination have multiple blocks?
         */
        get hasMultipleBlocks(): boolean {
            return paginator.blocks > 1;
        },

        /**
         * Returns the number of records in the last page.
         */
        get recordsInLastPage(): number {
            let lastPageRemainder = paginator.count % paginator.perPage;
            return lastPageRemainder > 0 ? lastPageRemainder : paginator.perPage;
        },

        /**
         * Returns the absolute index of the first record on the current page,
         * or 0 when there are no records.
         */
        get firstRecord(): number {
            if (paginator.count === 0) {
                return 0;
            }
            return (paginator.safePage * paginator.perPage) - paginator.perPage + 1;
        },

        /**
         * Returns the absolute index of the last record on the current page,
         * or 0 when there are no records.
         */
        get lastRecord(): number {
            if (paginator.count === 0) {
                return 0;
            }
            if (paginator.isLastPage) {
                return paginator.firstRecord + paginator.recordsInLastPage - 1;
            }
            return paginator.safePage * paginator.perPage;
        },
    };
    return paginator;
}

/** What fazPaginator returns. */
export type FazPaginator = ReturnType<typeof fazPaginator>;

/** The values of a paginator without a source, as signals. */
function ownValues(): FazPaginatorSource {
    const values = {} as FazPaginatorSource;
    bindReactive(values, "count", 0);
    bindReactive(values, "page", 1);
    bindReactive(values, "perBlock", 10);
    bindReactive(values, "perPage", 10);
    return values;
}
