/**
 * How an attribute becomes a value: a flag, text, a number, JSON, or a
 * function that receives the text.
 */
export type FazAttrType = BooleanConstructor | StringConstructor | NumberConstructor | JSON | ((text: string) => unknown);
/** One line of the attribute table: how the text of the page becomes a value. */
export interface FazAttr {
    type: FazAttrType;
    default?: unknown;
    reflect?: boolean;
}
/** The attribute table of a tag, by property name. */
export type FazAttrs = Record<string, FazAttr>;
/** The value, or also undefined when the attribute has no default. */
type Maybe<A extends FazAttr, V> = A extends {
    default: {};
} ? V : V | undefined;
/** The TypeScript type of the value that an attribute gives. */
type FazAttrValue<A extends FazAttr> = A["type"] extends BooleanConstructor ? Maybe<A, boolean> : A["type"] extends StringConstructor ? Maybe<A, string> : A["type"] extends NumberConstructor ? Maybe<A, number> : A["type"] extends (text: string) => infer V ? Maybe<A, V> : any;
/** The properties that a table of attributes creates. */
export type FazAttrValues<A extends FazAttrs> = {
    -readonly [K in keyof A]: FazAttrValue<A[K]>;
};
/** Turns the type maxItems into max-items. */
type Hyphenated<S extends string> = S extends `${infer First}${infer Rest}` ? `${First extends Lowercase<First> ? First : `-${Lowercase<First>}`}${Hyphenated<Rest>}` : S;
/** What the page can write on the tag, for JSX. */
export type FazTagAttributes<A extends FazAttrs> = {
    [K in keyof A & string as Hyphenated<K>]?: FazAttrValue<A[K]> | string;
};
/**
 * The name an attribute has in the page: maxItems is written max-items.
 *
 * @param property The name in the attribute table.
 */
export declare function attrName(property: string): string;
/**
 * Turns the text of an attribute into its value. A flag is on when it is
 * present and is not "false". Text that cannot be read gives the default.
 *
 * @param name The property, for the warning.
 * @param attr Its line in the attribute table.
 * @param text What the page wrote, or null when the attribute is absent.
 * @param warn Whether to log a warning when the text cannot be read.
 */
export declare function readAttr(name: string, attr: FazAttr, text: string | null, warn?: boolean): unknown;
/**
 * Whether setting the property also writes the attribute.
 *
 * @param attr Its line in the attribute table.
 */
export declare function reflects(attr: FazAttr): boolean;
export {};
//# sourceMappingURL=attrs.d.ts.map