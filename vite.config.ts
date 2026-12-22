import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

import { cloudflare } from "@cloudflare/vite-plugin";

declare const process: { env: Record<string, string | undefined> }

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => {
  // Local dev has no sign-in, so it uses the staging services and never the live ones.
  if (command === 'serve' && !isPreview) process.env.CLOUDFLARE_ENV ??= 'staging'
  return { plugins: [react(), cloudflare()] }
})