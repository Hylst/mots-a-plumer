import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  base: "/mots-a-plumer/",
  plugins: [react(), viteSingleFile()],
  build: {
    minify: "terser",
  },
});
