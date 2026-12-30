import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('clear-playlist').click({ force: true });
});

test("can see all albums", async ({ page }) => {
    await expect(page.getByTestId('album')).toHaveCount(3);
    await expect(page.getByTestId('album').filter({ hasText: "Remixes" })).toHaveCount(1);
});

test("can drag album to playlist", async ({ page }) => {
    const albumArt = await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art');
    await albumArt.dragTo(page.getByTestId('playlist-songs'), { force: true });
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
});

test("can play album", async ({ page }) => {
    await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
});

test("can queue album", async ({ page }) => {
    await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
    await page.getByTestId('queue-all').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(10);
});

test("can double click track to play without changing the playlist", async ({ page }) => {
    await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
    const album = page.getByRole('main');
    await album.getByText('Three Gates').click();
    await expect(page.getByTestId('player')).not.toContainText('Three Gates');
    await album.getByText('Three Gates').click({ clickCount: 2 });
    await expect(page.getByTestId('player')).toContainText('Three Gates');
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
});

test("can drag and drop track to playlist", async ({ page }) => {
    await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art').click({ force: true });
    await page.getByText('Three Gates').dragTo(page.getByTestId('playlist-songs'));
    await expect(page.getByTestId('playlist-song').getByText('Three Gates')).toBeVisible();
});

test("can drag and drop multiple tracks to playlist", async ({ page }) => {
    await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art').click({ force: true });
    await page.getByText('Above The Water').click();
    await page.getByText('Three Gates').click({ modifiers: ['Shift'] });
    await page.getByText('Three Gates').dragTo(page.getByTestId('playlist-songs'));
    await expect(page.getByTestId('playlist-song')).toHaveCount(3);
});

test("can drag and drop album art to playlist", async ({ page }) => {
    await page.getByTestId('album').filter({ hasText: "Hunted" }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('album-art').dragTo(page.getByTestId('playlist-songs'), { force: true });
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
});

test("can browse and queue albums from detailed list", async ({ page }) => {
    await page.getByTestId('album-display-mode').getByRole('button', { name: 'List' }).click();
    await expect(page.getByTestId('album-row')).toHaveCount(3);
    const row = page.getByTestId('album-row').filter({ hasText: "Hunted" });
    await expect(row).toContainText('5 songs');
    await row.getByTestId('queue-album').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(5);
});
