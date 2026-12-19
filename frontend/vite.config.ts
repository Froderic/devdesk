import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom", // run tests inside a fake browser
    setupFiles: "./src/test/setup.ts", // runs before each test file
  },
});
