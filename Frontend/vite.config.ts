import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, type Plugin } from 'vite'

// https://vite.dev/config/
const reflectedXss = (): Plugin => ({
        name: 'reflected-xss',
        configureServer(server) {
            server.middlewares.use('/xss/reflected', (req, res) => {
                const url = new URL(req.url ?? '', 'http://127.0.0.1');
                const query = url.searchParams.get('query') ?? '';
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                res.end(`
                    <!doctype html>
                    <html>
                        <body>
                            <h1>Results for: ${query}</h1>
                        </body>
                    </html>
                   `);
                });
            },
        });

export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    reflectedXss(),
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
