// Set VITE_SITE_NAME when building, or in `.env.local`, to give your own server another name
export const siteName: string = import.meta.env.VITE_SITE_NAME || "Polaris";
export const hasCustomName = siteName != "Polaris";
