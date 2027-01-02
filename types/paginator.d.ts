/** The four values that a paginator reads and writes. */
export interface FazPaginatorSource {
    count: number;
    page: number;
    perBlock: number;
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
export declare function fazPaginator(source?: FazPaginatorSource): {
    /** Number of total records/items. */
    count: number;
    /** Current page number, as it was set. See safePage. */
    page: number;
    /** Number of pages per block. */
    perBlock: number;
    /** Number of records per page. */
    perPage: number;
    /**
     * Returns the total number of blocks needed for the current settings.
     */
    readonly blocks: number;
    /**
     * Returns the total number of pages based on count and perPage.
     */
    readonly pages: number;
    /**
     * Returns a 'safe' current page value, always in the valid range.
     * The page itself stays as it was set. See outOfRange.
     */
    readonly safePage: number;
    /**
     * Does the page, as it was set, not exist?
     */
    readonly outOfRange: boolean;
    /**
     * Returns the current block number (1-based) for the current page.
     */
    readonly block: number;
    /**
     * Returns the first page number in the current block.
     */
    readonly blockStart: number;
    /**
     * Returns the last page number in the current block.
     * Handles the last block which may have fewer pages.
     */
    readonly blockEnd: number;
    /**
     * Returns the number of pages in the last block.
     */
    readonly pagesInLastBlock: number;
    /**
     * Returns an array of page numbers in the current block.
     */
    readonly blockPages: number[];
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
    window(size: number): number[];
    /**
     * Checks if a given page is the current page.
     * @param page Page number to check
     */
    isCurrentPage(page: number): boolean;
    /**
     * Is the current page the first page?
     */
    readonly isFirstPage: boolean;
    /**
     * Is the current block the first block?
     */
    readonly isFirstBlock: boolean;
    /**
     * Is the current page the last page?
     */
    readonly isLastPage: boolean;
    /**
     * Is the current block the last block?
     */
    readonly isLastBlock: boolean;
    /**
     * Does the pagination have multiple pages?
     */
    readonly hasMultiplePages: boolean;
    /**
     * Does the pagination have multiple blocks?
     */
    readonly hasMultipleBlocks: boolean;
    /**
     * Returns the number of records in the last page.
     */
    readonly recordsInLastPage: number;
    /**
     * Returns the absolute index of the first record on the current page,
     * or 0 when there are no records.
     */
    readonly firstRecord: number;
    /**
     * Returns the absolute index of the last record on the current page,
     * or 0 when there are no records.
     */
    readonly lastRecord: number;
};
/** What fazPaginator returns. */
export type FazPaginator = ReturnType<typeof fazPaginator>;
//# sourceMappingURL=paginator.d.ts.map