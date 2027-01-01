/**
 * Makes the values and errors of a form that is already in the page.
 *
 *   const form = fazForm(tag);
 *
 * The tag has the form inside it, or is the form. It is looked up each time, so
 * a form replaced by the server keeps working. The errors are a signal:
 * whatever reads them follows them.
 */
export declare function fazForm(tag: HTMLElement): {
    /** The form of the page, or undefined when there is none. */
    readonly form: HTMLFormElement | undefined;
    /** The address written on the form, or undefined. */
    readonly action: string | undefined;
    /** The method written on the form. Without one it is get. */
    readonly method: string;
    /** All the errors, by field name. */
    errors: Record<string, string[]>;
    /**
     * The current values, by field name. With two fields of the same name, the
     * last one counts.
     */
    readonly values: Record<string, FormDataEntryValue>;
    /**
     * Forgets the errors of a field.
     * @param key The field name.
     */
    clearErrorsFor(key: string): void;
    /** Forgets the errors of every field. */
    clearErrors(): void;
    /**
     * Whether the field has errors.
     * @param key The field name.
     */
    hasErrorsFor(key: string): boolean;
    /** Whether any field has errors. */
    hasErrors(): boolean;
    /**
     * The messages of a field, or an empty list.
     * @param key The field name.
     */
    getErrorsFor(key: string): string[];
    /**
     * Adds a message to a field. Spaces around it are dropped, and neither an
     * empty message nor a repeated one goes in.
     * @param key The field name.
     * @param value The message.
     */
    pushError(key: string, value: string): void;
};
/** What fazForm returns. */
export type FazForm = ReturnType<typeof fazForm>;
//# sourceMappingURL=form.d.ts.map