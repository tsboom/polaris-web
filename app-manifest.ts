import type { Plugin } from "vite";

const fileName = "manifest.webmanifest";

// What browsers need to install the page as an app. It is made here because the name is a build setting.
export default function appManifest(name: string): Plugin {
	const manifest = JSON.stringify(
		{
			id: "/",
			name,
			short_name: name,
			description: "Listen to your music collection",
			start_url: "/",
			scope: "/",
			display: "standalone",
			background_color: "#100d1c",
			theme_color: "#100d1c",
			icons: [
				{ src: "/icon-192.png", sizes: "192x192", type: "image/png" },
				{ src: "/icon-512.png", sizes: "512x512", type: "image/png" },
				{ src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
			],
		},
		null,
		"\t",
	);

	return {
		name: "app-manifest",
		configureServer(server) {
			server.middlewares.use(`/${fileName}`, (_request, response) => {
				response.setHeader("Content-Type", "application/manifest+json");
				response.end(manifest);
			});
		},
		generateBundle() {
			this.emitFile({ type: "asset", fileName, source: manifest });
		},
		transformIndexHtml: () => [{ tag: "link", attrs: { rel: "manifest", href: `/${fileName}` }, injectTo: "head" }],
	};
}
