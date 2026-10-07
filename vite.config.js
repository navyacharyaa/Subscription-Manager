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
    coverage: { include: ["src/**/*.{js,jsx}"], exclude: ["src/main.jsx", "src/**/*.test.*"] },
  },
});
