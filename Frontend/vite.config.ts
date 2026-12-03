import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, type Plugin } from 'vite'

// https://vite.dev/config/

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; " +
    "script-src 'self'; " +
    "style-src 'self'; " +
    "img-src 'self' data:; " +
    "connect-src 'self' http://127.0.0.1:8000 ws://localhost:5173; " +
    "base-uri 'self'; " +
    "form-action 'self'; " +
    "frame-ancestors 'none'",
}

export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  server: {
	  proxy: {
		  '/api': {
			  target: 'http://127.0.0.1:8000',
			  changeOrigin: true,
			  rewrite: (path) => path.replace(/^\api/, ''),
		  },
	  },
      headers: securityHeaders,
  },
  preview: {
      headers: securityHeaders,
  },
})
