import { fileURLToPath, URL } from "url";
import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import appManifest from "./app-manifest";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
	plugins: [vue(), appManifest(loadEnv(mode, process.cwd()).VITE_SITE_NAME || "Polaris")],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	server: {
		proxy: {
			"/api": "http://localhost:5050",
		},
	},
}));
