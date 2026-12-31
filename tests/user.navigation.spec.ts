import { test, expect } from '@playwright/test';

const pages = ['search', 'files', 'artists', 'albums', 'mixes', 'playlists', 'genres', 'settings'];

test("Sidebar links to every page", async ({ page }) => {
    await page.goto("/");
    const items = page.getByTestId('sidebar').locator('li [data-pw]');
    await expect(items).toHaveCount(pages.length);
    expect(await items.evaluateAll(e => e.map(i => i.getAttribute('data-pw')))).toEqual(pages);
    await page.getByTestId('sidebar').getByTestId('genres').click();
    await expect(page).toHaveURL(/#\/genres$/);
});

for (const [name, width, height] of [["small phone", 320, 568], ["sideways phone", 667, 375], ["tablet", 768, 1024]] as const) {
    test(`Navigation fits on a ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto("/");
        const navigation = page.getByTestId('mobile-navigation');
        const items = navigation.locator('button');
        await expect(items).toHaveCount(pages.length);
        expect(await items.evaluateAll(e => e.map(i => i.getAttribute('data-pw')))).toEqual(pages);
        // Icons take more room until their font has loaded
        await expect.poll(() => navigation.evaluate(n => n.scrollHeight <= n.clientHeight && n.scrollWidth <= n.clientWidth)).toBe(true);
        await navigation.getByTestId('genres').click();
        await expect(page).toHaveURL(/#\/genres$/);
    });
}

test("Headings and names of folders are bold", async ({ page }) => {
    for (const [url, title] of [["files", "Files"], ["artists", "Artists"], ["albums", "Albums"], ["genres", "Genres"], ["playlists", "Playlists"], ["settings/preferences", "Settings"]]) {
        await page.goto(`/#/${url}`);
        await expect(page.getByRole('heading', { name: title, exact: true })).toHaveCSS('font-weight', '700');
    }

    await page.goto("/#/files");
    const folder = page.getByTestId('node').first();
    await expect(folder.locator('.material-icons-round').last()).toHaveText('folder');
    await expect(folder.locator('span[title]')).toHaveCSS('font-weight', '700');
});

test("the browser tab has an icon", async ({ page }) => {
    await page.goto("/");
    const widths = await page.evaluate(() => Promise.all([...document.querySelectorAll<HTMLLinkElement>('link[rel$="icon"]')].map(async link => {
        const image = new Image();
        image.src = link.href;
        await image.decode();
        return image.naturalWidth;
    })));
    expect(widths).toHaveLength(4);
    expect(Math.min(...widths)).toBeGreaterThan(0);
});
