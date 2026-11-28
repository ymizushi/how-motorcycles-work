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
  integrations: [react(), mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
