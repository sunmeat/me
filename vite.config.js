import {routePagesPlugin} from './scripts/route-pages.mjs'
import {offlinePlugin} from './scripts/offline.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),offlinePlugin(),routePagesPlugin()],
  base: '/',
  build: { rolldownOptions: { input: { main: 'index.html', newsDesk: 'news-desk.html' } } },
})
