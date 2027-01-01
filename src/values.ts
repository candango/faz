
/**
 * Whether the text is "true", in any case. The attribute table does not use it:
 * there a flag is on when it is present.
 *
 * @param value The text, or null.
 */
export function toBoolean(value: string | null): boolean {
    if (value === null) {
        return false;
    }
    return value.toLowerCase() === "true";
}

/** A random id that can be used on an element, such as _k3j9x0a2b. */
export function randomId() {
    // SEE: https://gist.github.com/gordonbrander/2230317
    // Math.random should be unique because of its seeding algorithm.
    // Convert it to base 36 (numbers + letters), and grab the first
    // 9 characters
    // after the decimal.
    return "_" + Math.random().toString(36).substring(2, 11);
}
