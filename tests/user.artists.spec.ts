import { test, expect } from '@playwright/test';

test("Can list all songs by an artist", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByText('view_list').click();
    await expect(page.getByTestId('artist-song')).toHaveCount(5);
    await expect(page.getByTestId('artist-song').filter({ hasText: 'Three Gates' })).toContainText('Hunted');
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
