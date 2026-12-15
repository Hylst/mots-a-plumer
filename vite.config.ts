import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  base: "/mots-a-plumer/",
  plugins: [react(), tailwindcss(), viteSingleFile()],
});
