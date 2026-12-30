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
