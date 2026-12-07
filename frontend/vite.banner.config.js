import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],base:'./',publicDir:false,build:{outDir:'../05_시연/게임형배너_샘플/build',emptyOutDir:false,rollupOptions:{input:'banner.html'}}});
