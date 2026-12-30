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
        await page.getByTestId('queue-all').click();
        await page.getByTestId('save-playlist').click();
        await page.getByLabel('playlist name').fill(name);
        await page.getByTestId('submit-save-playlist').click();

        await page.getByTestId('sidebar').getByTestId('playlists').click();
        await page.getByTestId('saved-playlist').getByText(name).click();
        await expect(page.getByTestId('saved-playlist-songs').getByTestId('song').locator('visible=true')).toHaveCount(5);
        await page.getByTestId('queue-all').click();
        await expect(page.getByTestId('playlist-song')).toHaveCount(10);
        await page.getByTestId('clear-playlist').click();
        await page.getByTestId('queue-all').click();
        await expect(page.getByTestId('playlist-song')).toHaveCount(5);
        await page.getByTestId('clear-playlist').click();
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
    await page.getByTestId('queue-all').click();
    await page.getByTestId('save-playlist').click();
    await page.getByLabel('playlist name').fill(name);
    await page.getByTestId('submit-save-playlist').click();

    await page.getByTestId('sidebar').getByTestId('playlists').click();
    const row = page.getByTestId('saved-playlist').filter({ hasText: name });
    await expect(row).toContainText('testUser');
    await expect(row.getByRole('img', { name: 'Private' })).toBeVisible();
    for (const key of ['name', 'songs', 'duration', 'owner', 'created', 'visibility']) {
        await page.getByTestId(`sort-${key}`).click();
        await expect(row).toBeVisible();
    }

    await row.getByText(name).click();
    await expect(page.getByTestId('playlist-info')).toContainText('By testUser · Created less than an hour ago · 5 songs');
    await expect(page.getByRole('img', { name: 'Private' })).toBeVisible();
    await expect(page.getByTestId('playlist-private').getByRole('switch')).toBeChecked();
    await page.getByTestId('playlist-private').getByRole('switch').click();
    await expect(page.getByTestId('playlist-private').getByRole('switch')).not.toBeChecked();
    await expect(page.getByRole('img', { name: 'Public' })).toBeVisible();

    await page.getByTestId('sidebar').getByTestId('playlists').click();
    await expect(row.getByRole('img', { name: 'Public' })).toBeVisible();

    await row.getByText(name).click();
    await page.getByTestId('back').click();
    await expect(page).toHaveURL(/#\/playlists$/);

    await row.getByText(name).click();
    await page.getByTestId('delete-playlist').click();
});

test("Can describe playlists", async ({ page }) => {
    const name = `Described Playlist ${Math.random().toString()}`;
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await page.getByTestId('save-playlist').click();
    await page.getByLabel('playlist name').fill(name);
    await page.getByLabel('Description', { exact: true }).fill('Songs for a sunny day');
    await page.getByTestId('submit-save-playlist').click();

    await page.getByTestId('sidebar').getByTestId('playlists').click();
    const row = page.getByTestId('saved-playlist').filter({ hasText: name });
    await expect(row.getByTestId('playlist-description')).toHaveText('Songs for a sunny day');
    await row.getByText(name).click();

    const description = page.getByTestId('playlist-description');
    const input = page.getByPlaceholder('Describe this playlist');
    await expect(description).toHaveText('Songs for a sunny day');

    await page.getByTestId('edit-description').click();
    await input.fill('Never mind');
    await page.getByTestId('cancel-description').click();
    await expect(description).toHaveText('Songs for a sunny day');

    await page.getByTestId('edit-description').click();
    await input.fill('Songs for a rainy day');
    await page.getByTestId('save-description').click();
    await expect(description).toHaveText('Songs for a rainy day');
    await page.reload();
    await expect(description).toHaveText('Songs for a rainy day');

    await page.getByTestId('delete-playlist').click();
});
