import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Keep CRA's port so existing backend CORS settings for http://localhost:3000 keep working.
  server: { port: 3000 },
  preview: { port: 3000 },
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
