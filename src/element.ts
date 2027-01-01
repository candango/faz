import { createEffect, createRoot, createSignal, untrack } from "solid-js";
import { attrName, readAttr, reflects } from "./attrs";
import type { FazAttr, FazAttrs, FazAttrValues } from "./attrs";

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
export type FazElement<A extends FazAttrs = {}, M = {}> =
    HTMLElement & FazAttrValues<A> & FazActions & M;

/** What Faz keeps about each tag. */
interface State {
    attrs: FazAttrs;
    signals: Record<string, ReturnType<typeof createSignal<unknown>>>;
    // Changes when the content is edited from outside.
    edits: ReturnType<typeof createSignal<void>>;
    observer: MutationObserver;
    starts: (() => void | (() => void))[];
    stops: (() => void)[];
    // A constructor must not touch attributes, so writing waits for the page.
    entered: boolean;
    ready: boolean;
    running: boolean;
}

const states = new WeakMap<Node, State>();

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
export function fazElement<const A extends FazAttrs, M extends object | void = void>(
    name: string, attrs: A, setup: (tag: FazElement<A>) => M
): void {
    for (const property of Object.keys(attrs).filter(key => key in HTMLElement.prototype)) {
        console.warn(`Faz: ${property} replaces a native property in ${name}`);
    }

    // The browser only accepts a class. Everything it does is in the functions.
    class Tag extends HTMLElement {
        static observedAttributes = Object.keys(attrs).map(attrName);

        constructor() {
            super();
            states.set(this, createState(this, attrs));
        }

        /** Called by the browser when the tag enters the page. */
        connectedCallback() {
            enter(this, setup as unknown as (tag: HTMLElement) => object | void);
        }

        /** Called by the browser when the tag leaves the page. */
        disconnectedCallback() {
            leave(this);
        }

        /** Called by the browser when an attribute of the table changes. */
        attributeChangedCallback(attribute: string, _: string | null, text: string | null) {
            follow(this, attribute, text);
        }
    }

    for (const property of Object.keys(attrs)) {
        Object.defineProperty(Tag.prototype, property, {
            configurable: true,
            enumerable: true,
            get() { return states.get(this)!.signals[property][0](); },
            set(value) { write(this, property, value); },
        });
    }
    Object.assign(Tag.prototype, { keep, repeat, whileLive, emit });

    customElements.define(name, Tag);
}

/** Makes the signals of the attributes and the observer of outside edits. */
function createState(tag: HTMLElement, attrs: FazAttrs): State {
    const signals = Object.fromEntries(Object.entries(attrs)
        .map(([property, attr]) => [property, createSignal<unknown>(attr.default)]));
    return {
        attrs,
        signals,
        edits: createSignal<void>(undefined, { equals: false }),
        observer: new MutationObserver(records => {
            if (records.some(record => owner(record.target) === tag)) restore(tag);
        }),
        starts: [],
        stops: [],
        entered: false,
        ready: false,
        running: false,
    };
}

/**
 * The tag entered the page. The first time it runs setup and fires faz-init;
 * when it returns, only what was stopped starts again.
 */
function enter(tag: HTMLElement, setup: (tag: HTMLElement) => object | void) {
    const state = states.get(tag)!;
    state.entered = true;
    for (const property of Object.keys(state.attrs)) {
        // Set by the page before the tag was defined, so it hides the property.
        const early = Object.getOwnPropertyDescriptor(tag, property);
        if (early) {
            delete (tag as any)[property];
            (tag as any)[property] = early.value;
        }
        reflect(tag, property, untrack(state.signals[property][0]));
    }

    // Waits for the tags around it, which can be defined in the same script.
    queueMicrotask(() => {
        if (!tag.isConnected || state.running) return;
        const isNew = !state.ready;
        state.ready = true;
        if (isNew) Object.assign(tag, setup(tag));

        state.running = true;
        state.observer.observe(tag, { attributes: true, childList: true, subtree: true });
        state.stops = state.starts.flatMap(start => start() ?? []);
        if (isNew) {
            emit.call(tag, "init");
        } else {
            restore(tag);
        }
    });
}

/** The tag left the page: stops the observer and everything from whileLive. */
function leave(tag: HTMLElement) {
    const state = states.get(tag)!;
    state.running = false;
    state.observer.disconnect();
    state.stops.splice(0).forEach(stop => stop());
}

/** The attribute changed in the page: the property follows. */
function follow(tag: HTMLElement, attribute: string, text: string | null) {
    const { attrs, signals } = states.get(tag)!;
    const property = Object.keys(attrs).find(key => attrName(key) === attribute)!;
    const value = readAttr(property, attrs[property], text);
    const [get, set] = signals[property];
    if (untrack(get) !== value) set(() => value);
}

/**
 * The property was set in code: the attribute goes first, so whatever reacts
 * to the property already sees the styles that the attribute brings.
 */
function write(tag: HTMLElement, property: string, value: unknown) {
    reflect(tag, property, value);
    states.get(tag)!.signals[property][1](() => value);
}

/** Writes the value on the attribute, when it is different and the table allows. */
function reflect(tag: HTMLElement, property: string, value: unknown) {
    const { attrs, entered } = states.get(tag)!;
    const attr: FazAttr = attrs[property];
    if (!entered || !reflects(attr)) return;

    const attribute = attrName(property);
    const current = readAttr(property, attr, tag.getAttribute(attribute), false);
    if (current === value || (attr.type === Boolean && Boolean(current) === Boolean(value))) return;

    if (value === undefined || value === null || value === false) {
        tag.removeAttribute(attribute);
    } else {
        tag.setAttribute(attribute, value === true ? "" : String(value));
    }
}

/** The closest Faz tag around a node, or the node itself. */
function owner(node: Node | null): Node | null {
    while (node && !states.has(node)) node = node.parentNode;
    return node;
}

/**
 * Runs every keep again after an outside edit, without reacting to what they
 * write back.
 */
function restore(tag: HTMLElement) {
    const { edits, observer } = states.get(tag)!;
    edits[1]();
    // Drops the records of what was just written back.
    observer.takeRecords();
}

/** See FazActions.keep. */
function keep(this: HTMLElement, update: () => void) {
    const { edits } = states.get(this)!;
    createRoot(() => createEffect(() => {
        edits[0]();
        update();
    }));
}

/** See FazActions.repeat. */
function repeat(this: HTMLElement, update: () => void, milliseconds: number) {
    whileLive.call(this, () => {
        update();
        const timer = setInterval(update, milliseconds);
        return () => clearInterval(timer);
    });
}

/** See FazActions.whileLive. */
function whileLive(this: HTMLElement, start: () => void | (() => void)) {
    const state = states.get(this)!;
    state.starts.push(start);
    if (state.running) state.stops.push(start() ?? (() => {}));
}

/** See FazActions.emit. */
function emit(this: HTMLElement, name: string, detail?: unknown) {
    this.dispatchEvent(new CustomEvent(`faz-${name}`, { bubbles: true, detail }));
}
