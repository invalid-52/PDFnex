import { cpSync, mkdirSync } from 'node:fs'
import { defineConfig } from 'vite'

// Match the renderer version and keep PDF data requests on this origin.
mkdirSync('public/pdfjs', { recursive: true })
for (const asset of ['cmaps', 'standard_fonts', 'wasm', 'iccs', 'LICENSE']) {
  cpSync('node_modules/pdfjs-dist/' + asset, 'public/pdfjs/' + asset, { recursive: true })
}
export default defineConfig({
  optimizeDeps: {
    include: ['react', 'react-dom/client', 'lucide-react', 'pdfjs-dist', 'pdf-lib', 'fflate'],
  },
  base: './',
  build: { target: 'es2022' },
  worker: { format: 'es' },
})
