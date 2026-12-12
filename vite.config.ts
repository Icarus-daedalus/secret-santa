import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, '.', 'SANTA_').SANTA_API || 'http://127.0.0.1:8080'
  const proxy = { '/api': target, '/health': target }
  return {
    plugins: [react()],
    server: { host: 'localhost', port: 5173, strictPort: true, proxy },
    preview: { host: 'localhost', proxy },
  }
})
