import { ThemeData } from "@/theming";

export default {
	name: "Ghost",
	polarity: "dark",
	style: "terminal",
	accentHue: 143,
	accentHueVariation: 0,
	// Backgrounds of buttons are light enough for dark text, and the text shades for dark backgrounds
	accentLightness: [0.97, 0.95, 0.92, 0.88, 0.84, 0.82, 0.8, 0.77, 0.72, 0.36, 0.26],
	accentChroma: 0.17,
	"surface-0": "#fffaf3",
	"surface-50": "#fbf3e9",
	"surface-100": "#f5ebdf",
	"surface-200": "#ecdfd1",
	"surface-300": "#e0d0c1",
	"surface-400": "#cfbcae",
	"surface-500": "#bda89c",
	"surface-600": "#a9938a",
	"surface-700": "#7d6870",
	"surface-800": "#241f3b",
	"surface-900": "#191529",
	"surface-950": "#100d1c",
} as ThemeData;
