import type { FazAttrs, FazAttrValues } from "./attrs";
/** What every tag made with fazElement can do. */
export interface FazActions {
    /**
     * Runs update now, whenever a signal it reads changes, and whenever the
     * content of the tag is edited from outside.
     *
     * Use it for everything the tag adds to the markup: roles, ARIA attributes,
     * extra elements. A morph swap makes the content equal to the HTML from
     * the server, which does not have those additions.
     */
    keep(update: () => void): void;
    /**
     * Runs update when the tag enters the page and then at each interval, until
     * the tag leaves. It starts again when the tag returns.
     */
    repeat(update: () => void, milliseconds: number): void;
    /**
     * Runs start each time the tag enters the page, and what start returns each
     * time it leaves. For what the tag has to clean up, such as a listener on
     * the document or a connection.
     */
    whileLive(start: () => void | (() => void)): void;
    /**
     * Tells the page that something happened, with a bubbling faz-<name> event.
     *
     * @param name The name, without faz-.
     * @param detail What goes in event.detail.
     */
    emit(name: string, detail?: unknown): void;
}
/** A tag made with fazElement: its attributes, its actions and its methods. */
export type FazElement<A extends FazAttrs = {}, M = {}> = HTMLElement & FazAttrValues<A> & FazActions & M;
/**
 * Makes a tag: "faz" is Portuguese for "makes".
 *
 *   fazElement("order-card", { total: { type: Number, default: 0 } }, tag => {
 *       tag.keep(() => { tag.title = `Total: ${tag.total}`; });
 *   });
 *
 * setup runs once per tag, when its content is in place. The markup comes from
 * the page; setup only adds behavior. What it returns becomes public methods.
 */
export declare function fazElement<const A extends FazAttrs, M extends object | void = void>(name: string, attrs: A, setup: (tag: FazElement<A>) => M): void;
//# sourceMappingURL=element.d.ts.map