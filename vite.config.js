import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite';
import svgr from "vite-plugin-svgr";

// https://vitejs.dev/config/
export default defineConfig({
  base: "/kmb-dpip/",
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          const pkg = id.toString().split('node_modules/')[1].split('/')[0].toString();
          if (pkg === 'react' || pkg === 'react-dom' || pkg === 'scheduler') return 'react-vendor';
          if (pkg === '@reduxjs' || pkg === 'redux' || pkg === 'react-redux' || pkg === 'reselect' || pkg === 'immer' || pkg === 'redux-thunk') {
            return 'redux-vendor';
          }
          if (
            pkg === '@radix-ui' ||
            pkg === 'radix-ui' ||
            pkg === '@floating-ui' ||
            pkg === 'react-remove-scroll' ||
            pkg === 'react-remove-scroll-bar' ||
            pkg === 'react-style-singleton' ||
            pkg === 'aria-hidden' ||
            pkg === 'use-callback-ref' ||
            pkg === 'use-sidecar' ||
            pkg === 'get-nonce'
          ) {
            return 'radix-ui';
          }
          if (pkg === 'react-select' || pkg === '@emotion' || pkg === 'stylis' || pkg === 'memoize-one') {
            return 'react-select';
          }
          if (pkg === 'maplibre-gl') {
            return 'maplibre-gl';
          }
          if (pkg === 'three') {
            return 'three-vendor';
          }
          return 'vendor';
        }
      }
    }
  },
  plugins: [
    react(
      {
        babel: {
          plugins: [],
          babelrc: true, // Use .babelrc.js for configuration
        },
      }
    ),
    tailwindcss(),
    svgr()],
  server: {
    open: true,
  }
})
