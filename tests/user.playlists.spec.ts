import { test, expect } from '@playwright/test';

test("Can save, retrieve, delete playlist", async ({ page }) => {
    const names = [
        `My Playlist ${Math.random().toString()}`,
        '???',
    ];
    for (const name of names) {
        await page.goto("/");
        await page.getByTestId('sidebar').getByTestId('albums').click();
        await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
        await page.getByTestId('play-all').click();
        await page.getByTestId('save-playlist').click();
        await page.getByLabel('playlist name').fill(name);
        await page.getByTestId('submit-save-playlist').click();

        await page.getByTestId('sidebar').getByTestId('playlists').click();
        await page.getByTestId('saved-playlist').getByText(name).click();
        await expect(page.getByTestId('saved-playlist-songs').getByTestId('song').locator('visible=true')).toHaveCount(5);
        await page.getByTestId('delete-playlist').click();

        await page.getByTestId('sidebar').getByTestId('playlists').click();
        await expect(page.getByTestId('saved-playlist').getByText(name)).toHaveCount(0);
    }
});

test("Can sort playlists and make them public", async ({ page }) => {
    const name = `Shared Playlist ${Math.random().toString()}`;
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('play-all').click();
    await page.getByTestId('save-playlist').click();
    await page.getByLabel('playlist name').fill(name);
    await page.getByTestId('submit-save-playlist').click();

    await page.getByTestId('sidebar').getByTestId('playlists').click();
    const row = page.getByTestId('saved-playlist').filter({ hasText: name });
    await expect(row).toContainText('testUser');
    await expect(row).toContainText('Private');
    for (const key of ['name', 'songs', 'duration', 'owner', 'created', 'visibility']) {
        await page.getByTestId(`sort-${key}`).click();
        await expect(row).toBeVisible();
    }

    await row.getByText(name).click();
    await expect(page.getByTestId('playlist-info')).toContainText('By testUser · Created less than an hour ago · 5 songs');
    await page.getByTestId('playlist-visibility').getByRole('switch').click();
    await expect(page.getByTestId('playlist-visibility').getByRole('switch')).toBeChecked();

    await page.getByTestId('sidebar').getByTestId('playlists').click();
    await expect(row).toContainText('Public');

    await row.getByText(name).click();
    await page.getByTestId('back').click();
    await expect(page).toHaveURL(/#\/playlists$/);

    await row.getByText(name).click();
    await page.getByTestId('delete-playlist').click();
});
