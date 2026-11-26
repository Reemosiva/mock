import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // ── Exact deep-path aliases (must be listed BEFORE prefix aliases) ──────
      {
        find: '/components/agents-ui/blocks/agent-session-view-01/components/agent-session-block',
        replacement: path.resolve(import.meta.dirname, './src/components/agents-ui/agent-session-block.tsx'),
      },

      // ── /components/ui/* primitives that live inside agents-ui ───────────
      { find: '/components/ui/bubble',          replacement: path.resolve(import.meta.dirname, './src/components/agents-ui/bubble.tsx') },
      { find: '/components/ui/message',         replacement: path.resolve(import.meta.dirname, './src/components/agents-ui/message.tsx') },
      { find: '/components/ui/marker',          replacement: path.resolve(import.meta.dirname, './src/components/agents-ui/marker.tsx') },
      { find: '/components/ui/message-scroller',replacement: path.resolve(import.meta.dirname, './src/components/agents-ui/message-scroller.tsx') },

      // ── /components/ui/* that live in src/components/ui ─────────────────
      { find: '/components/ui/button',  replacement: path.resolve(import.meta.dirname, './src/components/ui/button.tsx') },
      { find: '/components/ui/toggle',  replacement: path.resolve(import.meta.dirname, './src/components/ui/toggle.tsx') },
      { find: '/components/ui/select',  replacement: path.resolve(import.meta.dirname, './src/components/ui/select.tsx') },

      // ── Short /ui/* aliases (shadcn Base-UI style, e.g. message-scroller.tsx) ─
      { find: '/ui/button', replacement: path.resolve(import.meta.dirname, './src/components/ui/button.tsx') },
      { find: '/ui/toggle', replacement: path.resolve(import.meta.dirname, './src/components/ui/toggle.tsx') },
      { find: '/ui/select', replacement: path.resolve(import.meta.dirname, './src/components/ui/select.tsx') },

      // ── Directory prefix aliases (come last so specifics win above) ──────
      { find: '/components/agents-ui', replacement: path.resolve(import.meta.dirname, './src/components/agents-ui') },
      { find: '/components/ui',        replacement: path.resolve(import.meta.dirname, './src/components/ui') },
      { find: '/hooks/agents-ui',      replacement: path.resolve(import.meta.dirname, './src/hooks/agents-ui') },
      { find: '/lib/utils',            replacement: path.resolve(import.meta.dirname, './src/lib/utils.ts') },
      { find: '@',                     replacement: path.resolve(import.meta.dirname, './src') },
    ],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})

