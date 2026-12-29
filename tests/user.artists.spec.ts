import { test, expect } from '@playwright/test';

test("Can list all songs by an artist", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByText('view_list').click();
    await expect(page.getByTestId('artist-song')).toHaveCount(5);
    await expect(page.getByTestId('artist-song').filter({ hasText: 'Three Gates' })).toContainText('Hunted');
});

test("Can go back after selecting an artist and an album", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
    await expect(page).toHaveURL(/#\/albums\/Khemmis\/Hunted$/);
    await page.getByTestId('back').click();
    await expect(page).toHaveURL(/#\/artists\/Khemmis$/);
    await page.getByTestId('back').click();
    await expect(page).toHaveURL(/#\/artists$/);
});

test("Can sort songs by an artist", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByText('view_list').click();
    await page.getByTestId('sort-title').click();
    await expect(page.getByTestId('artist-song').first()).toContainText('Above The Water');
    await page.getByTestId('sort-title').click();
    await expect(page.getByTestId('artist-song').last()).toContainText('Above The Water');
});

test("Can queue a single song from an artist", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('clear-playlist').click({ force: true });
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByText('view_list').click();
    await page.getByTestId('artist-song').filter({ hasText: 'Three Gates' }).getByTestId('queue-song').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(1);
    await expect(page.getByTestId('playlist-song')).toContainText('Three Gates');
});

test("Can browse artists as a grid", async ({ page }) => {
    // Don't depend on third-party services
    await page.route(/wikidata\.org|wikimedia\.org/, route => route.abort());
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByTestId('artists-display-mode').getByText('apps').click();
    await page.getByTestId('artist').getByText('Khemmis', { exact: true }).click();
    await expect(page.getByTestId('artist-display-mode')).toBeVisible();
});

test("Long titles are not cut off in the song table", async ({ page }) => {
    const title = "A Very Long Title ".repeat(12).trim();
    await page.route("**/api/album/**", async route => {
        const response = await route.fetch();
        const album = await response.json();
        album.songs[0].title = title;
        await route.fulfill({ response, json: album });
    });
    await page.setViewportSize({ width: 1300, height: 900 });
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByText('view_list').click();
    const cell = page.getByTestId('artist-song').getByTitle(title);
    await expect(cell).toBeVisible();
    await expect.poll(() => cell.evaluate(e => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth)).toBe(true);
});
