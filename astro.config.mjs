import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import katex from 'katex';

const hasClass = (node, cls) =>
  Array.isArray(node?.properties?.className) && node.properties.className.includes(cls);

const katexPlugin = {
  name: 'katex-math',
  element: {
    filter: ['pre', 'code'],
    visit(node, ctx) {
      if (node.tagName === 'pre') {
        const codeChild = node.children?.find(
          (c) => c.type === 'element' && c.tagName === 'code' && hasClass(c, 'math-display')
        );
        if (!codeChild) return;
        return {
          type: 'raw',
          value: katex.renderToString(ctx.textContent(codeChild), {
            displayMode: true,
            throwOnError: false,
          }),
        };
      }
      if (node.tagName === 'code' && hasClass(node, 'math-inline')) {
        return {
          type: 'raw',
          value: katex.renderToString(ctx.textContent(node), {
            displayMode: false,
            throwOnError: false,
          }),
        };
      }
    },
  },
};

export default defineConfig({
  site: 'https://jianinggou.top',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    processor: satteri({
      features: { math: true },
      hastPlugins: [katexPlugin],
    }),
    syntaxHighlight: {
      type: 'shiki',
      excludeLangs: ['math'],
    },
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
});
