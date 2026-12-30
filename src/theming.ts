import { useMode, modeRgb, modeOklch, Oklch, Rgb, toGamut } from "culori/fn";

import Blue from "./themes/blue";
import Brown from "./themes/brown";
import Dark from "./themes/dark";
import Light from "./themes/light";
import Ghost from "./themes/ghost";
import GhostContrast from "./themes/ghost-contrast";
import GhostLight from "./themes/ghost-light";

const rgb = useMode(modeRgb);
const oklch = useMode(modeOklch);

export type ThemeData = {
	name: string;
	polarity: "light" | "dark",
	// Terminal themes have frames and characters instead of cards and icons. See terminal.css.
	style?: "terminal",
	accentHue?: number,
	// Replace the lightness and chroma of the reference ramp, so that every shade stays readable
	accentLightness?: number[],
	accentChroma?: number,
	// How much the hue varies between light and dark shades, as a fraction of the usual amount
	accentHueVariation?: number;
	"surface-0": string;
	"surface-50": string;
	"surface-100": string;
	"surface-200": string;
	"surface-300": string;
	"surface-400": string;
	"surface-500": string;
	"surface-600": string;
	"surface-700": string;
	"surface-800": string;
	"surface-900": string;
	"surface-950": string;
};

export enum Theme {
	BLUE = "blue",
	BROWN = "brown",
	DARK = "dark",
	LIGHT = "light",
	GHOST = "ghost",
	GHOST_CONTRAST = "ghost-contrast",
	GHOST_LIGHT = "ghost-light",
}

const themes: Map<Theme, ThemeData> = new Map([
	[Theme.BLUE, Blue],
	[Theme.BROWN, Brown],
	[Theme.DARK, Dark],
	[Theme.LIGHT, Light],
	[Theme.GHOST, Ghost],
	[Theme.GHOST_CONTRAST, GhostContrast],
	[Theme.GHOST_LIGHT, GhostLight],
]);

export function getThemeName(theme: Theme): string {
	const themeData = themes.get(theme)!;
	return themeData.name;
}

export function isKnownTheme(theme: string): boolean {
	return themes.has(theme as Theme);
}

export function getThemePolarity(theme: Theme): "light" | "dark" {
	const themeData = themes.get(theme)!;
	return themeData.polarity;
}

export function isTerminalTheme(theme: Theme): boolean {
	return themes.get(theme)?.style == "terminal";
}

export function getDefaultTheme(): Theme {
	// Set in the accessibility options of the computer or phone
	const wantsContrast = window.matchMedia("(prefers-contrast: more)").matches;
	return wantsContrast ? Theme.GHOST_CONTRAST : Theme.GHOST;
}

const referenceRamp = [
	"#f6f9fe",
	"#ecf5fe",
	"#d4ebfc",
	"#b3e0f9",
	"#88d5f6",
	"#46c8f1",
	"#25b2ee",
	"#1196e4",
	"#0f75c2",
	"#0a4a89",
	"#041934"
];

export function getDefaultAccentHue(theme: Theme): number {
	const themeHue = themes.get(theme)?.accentHue;
	if (themeHue != undefined) {
		return themeHue;
	}
	const referenceShade = oklch(referenceRamp[5]);
	return referenceShade?.h || 0;
}

function clamp(value: number, min?: number, max?: number) {
	min = min || 0;
	max = (max == undefined) ? 1 : max;
	return Math.max(min, Math.min(value, max));
}

function rgbToString(rgb: Rgb) {
	const scale = (value: number) => Math.round(clamp(value) * 255);
	return `${scale(rgb.r)} ${scale(rgb.g)} ${scale(rgb.b)} `;
}

function hexToRGBString(hex: string) {
	const colorRGB = rgb(hex);
	if (!colorRGB) {
		return "0 0 0";
	}
	return rgbToString(colorRGB);
}

export function computeAccentRamp(theme: Theme, baseHue: number, chromaMultiplier: number): Rgb[] {

	const { accentLightness, accentChroma, accentHueVariation = 1 } = themes.get(theme) || {};
	const ramp = [];

	for (let i = 0; i < 11; i++) {
		const referenceShade = oklch(referenceRamp[i]);
		const referenceStop = oklch(referenceRamp[5]);

		if (!referenceShade || !referenceStop) {
			return [];
		}

		// The lightest and darkest shades have less color
		const chroma = accentChroma != undefined
			? accentChroma * Math.min(1, referenceShade.c / referenceStop.c * 1.6)
			: referenceShade.c;
		const hueShift = accentHueVariation * ((referenceShade.h || 0) - (referenceStop.h || 0));
		const shade: Oklch = {
			mode: "oklch",
			l: clamp(accentLightness?.[i] ?? referenceShade.l),
			c: clamp(chroma * chromaMultiplier),
			h: (baseHue + hueShift + 360) % 360,
		};

		const shadeRGB = toGamut("rgb", "oklch")(shade);
		if (shadeRGB) {
			ramp.push(shadeRGB);
		}
	}

	return ramp;
}

export function applyTheme(theme: Theme, accentBaseHue: number, accentChromaMultiplier: number) {
	let themeData = themes.get(theme);
	if (!themeData) {
		return;
	}

	document.documentElement.setAttribute("data-polaris-theme-polarity", themeData.polarity);
	document.documentElement.setAttribute("data-polaris-style", themeData.style || "modern");

	const style = document.documentElement.style;
	style.setProperty("--surface-0", hexToRGBString(themeData["surface-0"]));
	style.setProperty("--surface-50", hexToRGBString(themeData["surface-50"]));
	style.setProperty("--surface-100", hexToRGBString(themeData["surface-100"]));
	style.setProperty("--surface-200", hexToRGBString(themeData["surface-200"]));
	style.setProperty("--surface-300", hexToRGBString(themeData["surface-300"]));
	style.setProperty("--surface-400", hexToRGBString(themeData["surface-400"]));
	style.setProperty("--surface-500", hexToRGBString(themeData["surface-500"]));
	style.setProperty("--surface-600", hexToRGBString(themeData["surface-600"]));
	style.setProperty("--surface-700", hexToRGBString(themeData["surface-700"]));
	style.setProperty("--surface-800", hexToRGBString(themeData["surface-800"]));
	style.setProperty("--surface-900", hexToRGBString(themeData["surface-900"]));
	style.setProperty("--surface-950", hexToRGBString(themeData["surface-950"]));

	const accentRamp = computeAccentRamp(theme, accentBaseHue, accentChromaMultiplier);
	style.setProperty("--accent-0", "255 255 255");
	style.setProperty("--accent-50", rgbToString(accentRamp[0]));
	style.setProperty("--accent-100", rgbToString(accentRamp[1]));
	style.setProperty("--accent-200", rgbToString(accentRamp[2]));
	style.setProperty("--accent-300", rgbToString(accentRamp[3]));
	style.setProperty("--accent-400", rgbToString(accentRamp[4]));
	style.setProperty("--accent-500", rgbToString(accentRamp[5]));
	style.setProperty("--accent-600", rgbToString(accentRamp[6]));
	style.setProperty("--accent-700", rgbToString(accentRamp[7]));
	style.setProperty("--accent-800", rgbToString(accentRamp[8]));
	style.setProperty("--accent-900", rgbToString(accentRamp[9]));
	style.setProperty("--accent-950", rgbToString(accentRamp[10]));
}
