import { defineConfig } from "vitest/config";
import solid from "vite-plugin-solid";

export default defineConfig({
    plugins: [solid()],
    build: {
        lib: {
            entry: "src/index.ts",
            formats: ["es"],
            fileName: "index",
            cssFileName: "styles",
        },
        rollupOptions: { external: /^solid-js(\/|$)/ },
    },
    test: { environment: "jsdom" },
});
