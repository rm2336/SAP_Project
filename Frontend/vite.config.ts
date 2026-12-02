import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, type Plugin } from 'vite'

// https://vite.dev/config/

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
      headers: {
        "X-Content-Type-Options": "nosniff",
      },
  },
  preview: {
        "X-Content-Type-Options": "nosniff",
  },
})
