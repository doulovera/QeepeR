import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  server: {
    port: 3000,
    allowedHosts: [
      'laptop-u9bspiqq-1.tail4b0ff7.ts.net',
      'linux-samsung-laptop.tail4b0ff7.ts.net',
    ],
  },
  plugins: [
    tanstackStart(),
    nitro({
      traceDeps: ['firebase-admin', '@google-cloud/firestore*', 'google-gax*'],
    }),
    viteReact(),
  ],
})
