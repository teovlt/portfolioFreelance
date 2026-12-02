import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// The hero's text is set in these three files (Latin subset only, the others load on
// demand). Preloaded from the HTML, they download alongside the JS instead of after
// the CSS is parsed, so the title shows in its final font sooner
const preloadHeroFonts = (): Plugin => ({
  name: "preload-hero-fonts",
  apply: "build",
  transformIndexHtml(_html, ctx) {
    const files = Object.keys(ctx.bundle ?? {}).filter((f) =>
      /\/(inter-latin-wght-normal|fraunces-latin-opsz-normal|fraunces-latin-opsz-italic)-[\w-]+\.woff2$/.test(f),
    );
    return files.map((f) => ({
      tag: "link",
      attrs: { rel: "preload", href: `/${f}`, as: "font", type: "font/woff2", crossorigin: "" },
      injectTo: "head",
    }));
  },
});

export default defineConfig({
  base: "/",
  plugins: [react(), preloadHeroFonts()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        // Libraries change far less often than the site: in their own files,
        // a deploy only invalidates the app chunk in visitors' caches
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion"],
          i18n: ["i18next", "react-i18next"],
          forms: ["react-hook-form", "@hookform/resolvers", "zod"],
        },
      },
    },
  },
  assetsInclude: ["**/*.glb"],
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
    strictPort: !!process.env.PORT,
    // Uploaded images are stored as same-origin /api/uploads/... paths (nginx
    // proxies them in production); forward them to the local API in dev
    proxy: { "/api/uploads": "http://localhost:4000" },
  },
});
