import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.DEV_PORT);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DEV_PORT must be a valid TCP port in .env.');
  }
  if (!env.API_PROXY_PATH?.startsWith('/') || !env.API_PROXY_TARGET) {
    throw new Error('API_PROXY_PATH and API_PROXY_TARGET must be set in .env.');
  }

  return {
    plugins: [react()],
    server: {
      port,
      strictPort: true,
      proxy: {
        [env.API_PROXY_PATH]: {
          target: env.API_PROXY_TARGET,
          changeOrigin: true,
          timeout: 0,
          proxyTimeout: 0,
        },
      },
    },
  };
});
