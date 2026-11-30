// @ts-check
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// GitHub Pages では https://<user>.github.io/<repo>/ 配下に置かれるため、
// CI（.github/workflows/deploy.yml）から SITE_URL と BASE_PATH を渡す。
// ローカルでは未設定のまま `/` で動く。
const site = process.env.SITE_URL || undefined;
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  // 多言語対応の土台。日本語が既定で、URL に接頭辞を付けない（いまの URL のまま）。
  // 英語のページは /en/ 以下に置く（まだ無い）。UI 文字列は src/i18n/ui.ts。
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [react(), mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
