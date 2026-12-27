import { createSignal } from "solid-js";

/**
 * Form errors by field, as a signal: whatever reads them follows them.
 */
export function fazErrors() {
    const [errors, setErrors] = createSignal<Record<string, string[]>>({});

    return {
        add(field: string, message: string) {
            const text = message.trim();
            const current = errors()[field] ?? [];
            if (text && !current.includes(text)) {
                setErrors({ ...errors(), [field]: [...current, text] });
            }
        },
        clear(field?: string) {
            const { [field ?? ""]: _, ...rest } = errors();
            setErrors(field === undefined ? {} : rest);
        },
        of(field: string): string[] {
            return errors()[field] ?? [];
        },
        get any(): boolean {
            return Object.keys(errors()).length > 0;
        },
    };
}
