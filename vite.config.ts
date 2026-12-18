import { defineConfig } from "vitest/config";
import solid from "@solidjs/vite-plugin";

export default defineConfig({
    plugins: [solid()],
    build: {
        lib: {
            entry: "src/index.ts",
            formats: ["es"],
            fileName: "index",
            cssFileName: "styles",
        },
        rollupOptions: { external: /^(solid-js|@solidjs\/web)(\/|$)/ },
    },
    test: { environment: "jsdom" },
});
