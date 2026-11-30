import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Served from GitHub Pages at /Ai/quiz/ alongside the receipt app.
export default defineConfig({
  base: './',
  plugins: [react()],
})
