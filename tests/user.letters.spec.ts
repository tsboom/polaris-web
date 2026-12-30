import { test, expect, Page } from '@playwright/test';

// Three artists for each letter
const names = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].flatMap(l => [1, 2, 3].map(n => `${l} Artist ${n}`));

async function openArtists(page: Page) {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.route("**/api/artists", route => route.fulfill({
        json: names.map(name => ({
            name,
            num_albums_as_performer: 1,
            num_albums_as_additional_performer: 0,
            num_albums_as_composer: 0,
            num_albums_as_lyricist: 0,
            num_songs_by_genre: {},
            num_songs: 5,
        })),
    }));
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByTestId('artists-display-mode').getByRole('button', { name: 'List' }).click();
}

test("Can jump to a letter with a mouse", async ({ page }) => {
    await openArtists(page);
    await expect(page.getByText('A Artist 1', { exact: true })).toBeInViewport();
    await page.getByTestId('letter-index').getByText('M', { exact: true }).click();
    await expect(page.getByText('M Artist 1', { exact: true })).toBeInViewport();
    await expect(page.getByText('L Artist 3', { exact: true })).not.toBeInViewport();
    await expect(page.getByTestId('letter-bubble')).toHaveCount(0);
});

test("Can scroll while pointing at the letters", async ({ page }) => {
    await openArtists(page);
    await page.getByTestId('letter-index').hover();
    await page.mouse.wheel(0, 2000);
    await expect(page.getByText('A Artist 1', { exact: true })).not.toBeInViewport();
});

test("Letters are hidden when few artists are listed", async ({ page }) => {
    await openArtists(page);
    await expect(page.getByTestId('letter-index')).toBeVisible();
    await page.locator('#filter').fill('Q Artist');
    await expect(page.getByTestId('letter-index')).toHaveCount(0);
});
