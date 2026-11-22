import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export function populateLocalDevEnv(
  loadedEnv: Record<string, string>,
  targetProcessEnv: NodeJS.ProcessEnv = process.env
) {
  if (loadedEnv.GEMINI_API_KEY && !targetProcessEnv.GEMINI_API_KEY) {
    targetProcessEnv.GEMINI_API_KEY = loadedEnv.GEMINI_API_KEY;
  }
  if (loadedEnv.GEMINI_MODEL && !targetProcessEnv.GEMINI_MODEL) {
    targetProcessEnv.GEMINI_MODEL = loadedEnv.GEMINI_MODEL;
  }
}

export function devApiMiddlewarePlugin(): Plugin {
  return {
    name: 'dev-api-middleware',
    configureServer(server) {
      // Load local environment variables (.env, .env.local, etc.) into Node process.env for local development API handlers
      const env = loadEnv(server.config.mode, process.cwd(), '');
      populateLocalDevEnv(env);

      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/api/interpret' && req.method === 'POST') {
          let bodyStr = '';
          req.on('data', (chunk) => {
            bodyStr += chunk;
          });
          req.on('end', async () => {
            let body: any;
            try {
              body = JSON.parse(bodyStr || '{}');
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'INVALID_JSON',
                    message: 'Request body must be valid JSON.',
                  },
                })
              );
              return;
            }

            try {
              const { executeGeminiInterpretation } = await server.ssrLoadModule(
                '/src/features/natural-language/services/geminiService.ts'
              );
              const result = await executeGeminiInterpretation(body);
              const statusCode = result.success
                ? 200
                : result.error?.code === 'API_KEY_MISSING' ||
                  result.error?.code === 'API_UNAVAILABLE'
                ? 503
                : result.error?.code === 'EMPTY_PROMPT' ||
                  result.error?.code === 'PROMPT_TOO_LONG' ||
                  result.error?.code === 'INVALID_MODEL_ID'
                ? 400
                : result.error?.code === 'RATE_LIMITED'
                ? 429
                : 500;

              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
            } catch (err: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'GENERAL_ERROR',
                    message: 'Local server interpretation error.',
                  },
                })
              );
            }
          });
          return;
        }

        if (req.url === '/api/insights' && req.method === 'POST') {
          let bodyStr = '';
          req.on('data', (chunk) => {
            bodyStr += chunk;
          });
          req.on('end', async () => {
            let body: any;
            try {
              body = JSON.parse(bodyStr || '{}');
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'INVALID_JSON',
                    message: 'Request body must be valid JSON.',
                  },
                })
              );
              return;
            }

            try {
              const { executeGeminiInsights } = await server.ssrLoadModule(
                '/src/features/insights/services/geminiInsightsService.ts'
              );
              const result = await executeGeminiInsights(body);
              const statusCode = result.success
                ? 200
                : result.error?.code === 'API_KEY_MISSING' ||
                  result.error?.code === 'API_UNAVAILABLE'
                ? 503
                : result.error?.code === 'INVALID_REQUEST' ||
                  result.error?.code === 'INVALID_MODEL_ID' ||
                  result.error?.code === 'INVALID_JSON'
                ? 400
                : result.error?.code === 'RATE_LIMITED'
                ? 429
                : 500;

              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
            } catch (err: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'GENERAL_ERROR',
                    message: 'Local server insights generation error.',
                  },
                })
              );
            }
          });
          return;
        }
        next();
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), devApiMiddlewarePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-recharts': ['recharts'],
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-icons': ['lucide-react'],
          'realitycheck-engine': [
            'src/engine/index.ts',
            'src/engine/core/registry.ts',
            'src/engine/core/runner.ts',
            'src/engine/models/compoundGrowth.ts',
            'src/engine/models/studyProductivity.ts',
            'src/engine/models/businessPricing.ts',
          ],
        },
      },
    },
  },
});
