import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // This is important: any request to /api/* from the frontend
      // gets forwarded to your FastAPI backend at port 8000
      // This avoids CORS issues during development
      '/api': 'http://localhost:8000'
    }
  }
})