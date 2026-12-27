export interface FazPaginatorSource {
    // Records in the whole list.
    count: number;
    page: number;
    perPage: number;
    // Page numbers shown at a time.
    perBlock: number;
}

/**
 * Page math over anything that has count, page, perPage and perBlock.
 *
 * Nothing is copied: each value is computed from the source when it is read.
 * When the source is a Faz element its attributes are signals, so whatever
 * reads the paginator follows them.
 */
export function fazPaginator(source: FazPaginatorSource) {
    return {
        get pages(): number {
            return Math.max(1, Math.ceil(source.count / Math.max(1, source.perPage)));
        },
        // The page of the source, brought back into range.
        get current(): number {
            return Math.min(Math.max(1, source.page), this.pages);
        },
        get isFirst(): boolean {
            return this.current === 1;
        },
        get isLast(): boolean {
            return this.current === this.pages;
        },
        get firstOfBlock(): number {
            const size = Math.max(1, source.perBlock);
            return Math.floor((this.current - 1) / size) * size + 1;
        },
        get lastOfBlock(): number {
            return Math.min(this.firstOfBlock + Math.max(1, source.perBlock) - 1, this.pages);
        },
        get blockPages(): number[] {
            const first = this.firstOfBlock;
            return Array.from({ length: this.lastOfBlock - first + 1 }, (_, index) => first + index);
        },
        get firstRecord(): number {
            return source.count === 0 ? 0 : (this.current - 1) * source.perPage + 1;
        },
        get lastRecord(): number {
            return Math.min(this.current * source.perPage, source.count);
        },
    };
}
