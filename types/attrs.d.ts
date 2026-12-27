/**
 * How an attribute becomes a value: a flag, text, a number, JSON, or a
 * function that receives the text.
 */
export type FazAttrType = BooleanConstructor | StringConstructor | NumberConstructor | JSON | ((text: string) => unknown);
export interface FazAttr {
    type: FazAttrType;
    default?: unknown;
    reflect?: boolean;
}
export type FazAttrs = Record<string, FazAttr>;
type Maybe<A extends FazAttr, V> = A extends {
    default: {};
} ? V : V | undefined;
type FazAttrValue<A extends FazAttr> = A["type"] extends BooleanConstructor ? Maybe<A, boolean> : A["type"] extends StringConstructor ? Maybe<A, string> : A["type"] extends NumberConstructor ? Maybe<A, number> : A["type"] extends (text: string) => infer V ? Maybe<A, V> : any;
export type FazAttrValues<A extends FazAttrs> = {
    -readonly [K in keyof A]: FazAttrValue<A[K]>;
};
type Hyphenated<S extends string> = S extends `${infer First}${infer Rest}` ? `${First extends Lowercase<First> ? First : `-${Lowercase<First>}`}${Hyphenated<Rest>}` : S;
export type FazTagAttributes<A extends FazAttrs> = {
    [K in keyof A & string as Hyphenated<K>]?: FazAttrValue<A[K]> | string;
};
export declare function attrName(property: string): string;
export declare function readAttr(name: string, attr: FazAttr, text: string | null, warn?: boolean): unknown;
export declare function reflects(attr: FazAttr): boolean;
export {};
//# sourceMappingURL=attrs.d.ts.map