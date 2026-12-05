import tailwind3 from 'tailwindcss';
import tailwind4 from '@tailwindcss/postcss';
import autoprefixer from 'autoprefixer';

const legacyStyles = [tailwind3(), autoprefixer()];
const fourPaneStyles = [tailwind4(), {
    postcssPlugin: 'viewer-shadow-styles',
    OnceExit(root) {
        root.walkAtRules('layer', layer => {
            if (layer.params === 'theme') {
                layer.walkRules(rule => {
                    if (rule.selectors.includes(':host')) rule.selector = '.viewer';
                });
            }
            // Use Tailwind's property defaults in browsers that ignore @property inside shadow roots.
            if (layer.params === 'properties') {
                layer.walkAtRules('supports', rule => rule.replaceWith(...rule.nodes));
            }
        });
        // rem resolves against the host page even inside a shadow root.
        root.walkDecls(decl => {
            decl.value = decl.value.replace(/(-?(?:\d*\.)?\d+)rem\b/g, (_, size) => `${Number(size) * 16}px`);
        });
    },
}];

export default {
    plugins: [{
        postcssPlugin: 'viewer-styles',
        async Once(root, { postcss, result }) {
            const from = result.opts.from.split('?')[0];
            if (/\/node_modules\/(neuroglancer|codemirror)\//.test(from)) {
                // These packages ship document-level selectors alongside their widget styles.
                root.walkRules(rule => { rule.selector = rule.selector.replace(/:root\b/g, ':scope'); });
                const scope = postcss.atRule({name: 'scope', params: '(.tile-viewer)'});
                scope.append([...root.nodes]);
                root.append(scope);
                return;
            }
            // Keep Fontsource's unicode subsets independently loadable in Vite library builds.
            root.walkDecls('src', decl => {
                decl.value = decl.value.replace(/(noto-sans-[\w-]+\.woff2?)(?=['"]?\))/g, '$1?no-inline');
            });
            const plugins = from.endsWith('/four-pane-viewer.css') ? fourPaneStyles : legacyStyles;
            const compiled = await postcss(plugins).process(root, { ...result.opts, from });
            result.messages.push(...compiled.messages);
        },
    }],
};
