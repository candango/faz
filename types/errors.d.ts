/**
 * Form errors by field, as a signal: whatever reads them follows them.
 */
export declare function fazErrors(): {
    add(field: string, message: string): void;
    clear(field?: string): void;
    of(field: string): string[];
    readonly any: boolean;
};
//# sourceMappingURL=errors.d.ts.map