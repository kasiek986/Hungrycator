import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["backend/tests/**/*.test.ts", "frontend/src/**/*.unit.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["backend/src/**/*.ts", "frontend/src/utils/**/*.ts"],
      exclude: ["**/*.test.ts", "backend/src/index.ts"],
    },
  },
});
