import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Keep CRA's port so existing backend CORS settings for http://localhost:3000 keep working.
  // Strict: on another port CORS would block every request, so fail with a clear message instead.
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.js",
    css: false,
    // Full-app jsdom tests take well under a second each, but right after files change, the
    // first load can stall for 15-18s on Windows (likely antivirus scanning the new files).
    testTimeout: 30000,
    coverage: { include: ["src/**/*.{js,jsx}"], exclude: ["src/main.jsx", "src/**/*.test.*"] },
  },
});
