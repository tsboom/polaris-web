import { parseDisplayNames } from "@/display-names";

// Set VITE_SITE_NAME when building, or in `.env.local`, to give your own server another name
export const siteName: string = import.meta.env.VITE_SITE_NAME || "Polaris";
export const hasCustomName = siteName != "Polaris";

// Set VITE_DISPLAY_NAMES in the same way. These names are visible to anyone who can open the sign in page.
const displayNames = parseDisplayNames(import.meta.env.VITE_DISPLAY_NAMES || "");

// What other people see. Users still sign in with their username, and it identifies their playlists.
export function getDisplayName(username: string): string {
	return displayNames.get(username) || username;
}
