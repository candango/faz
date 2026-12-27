/**
 * esbuild plugin for projects that bundle Faz components.
 *
 * Resolves every solid-js import to the copy Faz itself uses. When Faz is
 * linked from a local checkout, the bundle would otherwise carry two copies.
 * Two copies do not share signals: property changes stop updating the DOM
 * without any error.
 */
export const singleSolid = {
    name: "faz-single-solid",
    setup(build) {
        const resolving = Symbol("faz-single-solid");
        build.onResolve({ filter: /^solid-js(\/.*)?$/ }, (args) => {
            if (args.pluginData === resolving) {
                return undefined;
            }
            return build.resolve(args.path, {
                kind: args.kind,
                pluginData: resolving,
                resolveDir: import.meta.dirname,
            });
        });
    },
};
