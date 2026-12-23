import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { searchForWorkspaceRoot, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Run every test in a timezone east of UTC so that local-date bugs show up.
process.env.TZ = 'Asia/Kolkata'

function preloadDisplayFont(base: string): Plugin {
  return {
    name: 'recall-preload-display-font',
    transformIndexHtml(html, ctx) {
      if (!ctx.bundle) return html
      const asset = Object.keys(ctx.bundle).find((key) => /bricolage-grotesque-latin-wght-normal.*\.woff2$/.test(key))
      if (!asset) return html
      return {
        html,
        tags: [
          {
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: `${base}${asset}` },
            injectTo: 'head',
          },
        ],
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const base = mode === 'preview' ? './' : '/'
  return {
    // The "preview" mode builds a self-contained bundle that works from any folder.
    base,
    plugins: [react(), tailwindcss(), preloadDisplayFont(base)],
    // Sheets live in the repo's top-level sheets/ folder; the dev server may read that folder and nothing else outside the app.
    server: { fs: { allow: [searchForWorkspaceRoot(process.cwd()), '../sheets'] } },
    test: {
      env: { VITE_DATA_SOURCE: 'mock' },
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})
