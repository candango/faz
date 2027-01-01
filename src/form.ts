
import { createSignal } from "solid-js";

/**
 * Makes the values and errors of a form that is already in the page.
 *
 *   const form = fazForm(tag);
 *
 * The tag has the form inside it, or is the form. It is looked up each time, so
 * a form replaced by the server keeps working. The errors are a signal:
 * whatever reads them follows them.
 */
export function fazForm(tag: HTMLElement) {
    const [errors, setErrors] = createSignal<Record<string, string[]>>({});

    const form = {
        /** The form of the page, or undefined when there is none. */
        get form(): HTMLFormElement|undefined {
            return tag instanceof HTMLFormElement
                ? tag
                : tag.querySelector("form") ?? undefined;
        },

        /** The address written on the form, or undefined. */
        get action(): string|undefined {
            return form.form?.getAttribute("action") ?? undefined;
        },

        /** The method written on the form. Without one it is get. */
        get method(): string {
            return form.form?.getAttribute("method") ?? "get";
        },

        /** All the errors, by field name. */
        get errors(): Record<string, string[]> { return errors(); },
        set errors(value: Record<string, string[]>) { setErrors(value); },

        /**
         * The current values, by field name. With two fields of the same name, the
         * last one counts.
         */
        get values(): Record<string, FormDataEntryValue> {
            const values: Record<string, FormDataEntryValue> = {};
            if (form.form === undefined) {
                return values;
            }
            const formData = new FormData(form.form);
            for (const [key, value] of formData.entries()) {
                values[key] = value;
            }
            return values;
        },

        /**
         * Forgets the errors of a field.
         * @param key The field name.
         */
        clearErrorsFor(key: string): void {
            const errors = { ...form.errors };
            if (key in errors) {
                delete errors[key];
            }
            form.errors = errors;
        },

        /** Forgets the errors of every field. */
        clearErrors(): void {
            form.errors = {};
        },

        /**
         * Whether the field has errors.
         * @param key The field name.
         */
        hasErrorsFor(key: string): boolean {
            return key in form.errors && form.errors[key].length > 0;
        },

        /** Whether any field has errors. */
        hasErrors(): boolean {
            return Object.values(form.errors).some(errors => errors.length > 0);
        },

        /**
         * The messages of a field, or an empty list.
         * @param key The field name.
         */
        getErrorsFor(key: string): string[] {
            return form.errors[key] || [];
        },

        /**
         * Adds a message to a field. Spaces around it are dropped, and neither an
         * empty message nor a repeated one goes in.
         * @param key The field name.
         * @param value The message.
         */
        pushError(key: string, value: string): void {
            value = value.trim();
            if (value) {
                const errors = { ...form.errors };
                if (!errors[key]) {
                    errors[key] = [];
                }
                if (!errors[key].includes(value)) {
                    errors[key].push(value);
                }
                form.errors = errors;
            }
        },
    };
    return form;
}

/** What fazForm returns. */
export type FazForm = ReturnType<typeof fazForm>;
