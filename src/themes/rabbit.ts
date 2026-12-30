import { ThemeData } from "@/theming";

export default {
	name: "White Rabbit",
	polarity: "dark",
	style: "terminal",
	accentHue: 188,
	// Backgrounds of buttons are light enough for dark text, and the text shades for dark backgrounds
	accentLightness: [0.97, 0.95, 0.92, 0.88, 0.84, 0.82, 0.8, 0.77, 0.72, 0.36, 0.26],
	accentChroma: 0.095,
	"surface-0": "#ffffff",
	"surface-50": "#f7f4fc",
	"surface-100": "#eee9f7",
	"surface-200": "#e2dcf0",
	"surface-300": "#d3cbe6",
	"surface-400": "#bfb6d9",
	"surface-500": "#aba1ca",
	"surface-600": "#988db9",
	"surface-700": "#6f6599",
	"surface-800": "#241f3b",
	"surface-900": "#191529",
	"surface-950": "#100d1c",
} as ThemeData;
