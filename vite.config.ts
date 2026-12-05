import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const httpsKeyPath = process.env.DEV_HTTPS_KEY;
const httpsCertPath = process.env.DEV_HTTPS_CERT;
const httpsConfig =
  httpsKeyPath && httpsCertPath
    ? {
        key: fs.readFileSync(httpsKeyPath),
        cert: fs.readFileSync(httpsCertPath),
      }
    : undefined;

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    ...(httpsConfig ? { https: httpsConfig } : {}),
  },
});
