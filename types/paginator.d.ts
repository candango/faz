export interface FazPaginatorSource {
    count: number;
    page: number;
    perPage: number;
    perBlock: number;
}
/**
 * Page math over anything that has count, page, perPage and perBlock.
 *
 * Nothing is copied: each value is computed from the source when it is read.
 * When the source is a Faz element its attributes are signals, so whatever
 * reads the paginator follows them.
 */
export declare function fazPaginator(source: FazPaginatorSource): {
    readonly pages: number;
    readonly current: number;
    readonly isFirst: boolean;
    readonly isLast: boolean;
    readonly firstOfBlock: number;
    readonly lastOfBlock: number;
    readonly blockPages: number[];
    readonly firstRecord: number;
    readonly lastRecord: number;
};
//# sourceMappingURL=paginator.d.ts.map