import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react(), tailwindcss()],
    clearScreen: false,
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        port: 1420,
        strictPort: true,
        host: '127.0.0.1',
        watch: {
            ignored: ['**/src-tauri/**'],
        },
    },
    build: {
        target: 'es2022',
        outDir: 'dist',
        sourcemap: false,
    },
});
