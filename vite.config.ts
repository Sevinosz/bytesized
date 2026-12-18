import { defineConfig } from "vite"; import react from "@vitejs/plugin-react"; import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({ plugins: [react(), VitePWA({
  registerType: "autoUpdate", includeAssets: ["icon.svg"],
  workbox: { cleanupOutdatedCaches: true, skipWaiting: true, clientsClaim: true, navigateFallback: "/index.html" },
  manifest: { name: "ByteSized", short_name: "ByteSized", display: "standalone", theme_color: "#0f1b2d", background_color: "#eef1f5", icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] } })] });
