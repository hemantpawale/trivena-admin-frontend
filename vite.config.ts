import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleDynamoApiRequest } from './src/server/dynamoBackend';

const dynamoBackendPlugin = (): Plugin => ({
  name: 'dynamo-backend-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      try {
        const handled = await handleDynamoApiRequest(req, res);
        if (!handled) {
          next();
        }
      } catch (err) {
        next(err);
      }
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    dynamoBackendPlugin(),
  ],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});

