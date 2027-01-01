import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { vercel } from '@tanstack/start-vercel/plugin';

export default defineConfig({
  plugins: [
    tanstackStart({
      server: {
        entry: 'server',
        adapter: vercel(),
      },
    }),
    react(),
    tsconfigPaths(),
    tailwindcss(),
  ],
});
