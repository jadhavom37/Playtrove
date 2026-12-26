import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { ARCADE_INFO } from "./src/content/arcade.js";
import { FAQ } from "./src/content/faq.js";
import { PRIVACY } from "./src/content/privacy.js";
import { PROFILE, STUDIO } from "./src/content/profile.js";

/** Hands the site's own text to the server, which puts it in the pages it sends. */
const contentForServer = {
  name: "content-for-server",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: ".content.json",
      source: JSON.stringify({ profile: PROFILE, studio: STUDIO, arcade: ARCADE_INFO, faq: FAQ, privacy: PRIVACY }),
    });
  },
};

export default defineConfig({
  plugins: [react(), contentForServer],
  // The 3D engine is one big file, downloaded only by the homepage.
  build: { chunkSizeWarningLimit: 600 },
  server: {
    port: 3000,
  },
});
