import { defineConfig } from "vite"; import react from "@vitejs/plugin-react"; import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({ plugins: [react(), VitePWA({ registerType: "autoUpdate", manifest: { name: "ByteSized", short_name: "ByteSized", display: "standalone", theme_color: "#14213d", background_color: "#f7f5ef", icons: [] } })] });
