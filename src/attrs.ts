/**
 * How an attribute becomes a value: a flag, text, a number, JSON, or a
 * function that receives the text.
 */
export type FazAttrType =
    | BooleanConstructor
    | StringConstructor
    | NumberConstructor
    | JSON
    | ((text: string) => unknown);

export interface FazAttr {
    type: FazAttrType;
    // Value while the attribute is absent.
    default?: unknown;
    // Whether setting the property also writes the attribute. On for flags,
    // text and numbers unless it says false.
    reflect?: boolean;
}

export type FazAttrs = Record<string, FazAttr>;

type Maybe<A extends FazAttr, V> = A extends { default: {} } ? V : V | undefined;

type FazAttrValue<A extends FazAttr> =
    A["type"] extends BooleanConstructor ? Maybe<A, boolean> :
    A["type"] extends StringConstructor ? Maybe<A, string> :
    A["type"] extends NumberConstructor ? Maybe<A, number> :
    A["type"] extends (text: string) => infer V ? Maybe<A, V> :
    any;

// The properties that a table of attributes creates.
export type FazAttrValues<A extends FazAttrs> = {
    -readonly [K in keyof A]: FazAttrValue<A[K]>;
};

type Hyphenated<S extends string> = S extends `${infer First}${infer Rest}`
    ? `${First extends Lowercase<First> ? First : `-${Lowercase<First>}`}${Hyphenated<Rest>}`
    : S;

// What the page can write on the tag, for JSX.
export type FazTagAttributes<A extends FazAttrs> = {
    [K in keyof A & string as Hyphenated<K>]?: FazAttrValue<A[K]> | string;
};

// maxItems is written max-items in the page.
export function attrName(property: string): string {
    return property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
}

// A flag is on when the attribute is present and is not "false".
export function readAttr(
    name: string, attr: FazAttr, text: string | null, warn: boolean = true
): unknown {
    if (text === null) {
        return attr.default;
    }
    if (attr.type === Boolean) {
        return text.toLowerCase() !== "false";
    }
    if (attr.type === String) {
        return text;
    }
    try {
        if (attr.type === JSON) {
            return JSON.parse(text);
        }
        const value = (attr.type as (text: string) => unknown)(text);
        if (Number.isNaN(value)) {
            throw new TypeError("not a number");
        }
        return value;
    } catch (error) {
        if (warn) {
            console.warn(`Faz: cannot read the attribute ${name}="${text}"`, error);
        }
        return attr.default;
    }
}

export function reflects(attr: FazAttr): boolean {
    const simple = attr.type === Boolean || attr.type === String || attr.type === Number;
    return attr.reflect ?? simple;
}
