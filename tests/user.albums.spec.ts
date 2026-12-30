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

test("The number of albums is shown", async ({ page }) => {
    const albums = ["One", "Two", "Three"].map(name => ({ name, main_artists: ["Someone"] }));
    await page.route(/\/api\/albums\/count$/, route => route.fulfill({ json: 1234 }));
    await page.route(/\/api\/albums\/long$/, route => route.fulfill({ json: albums.slice(1) }));
    await page.route(/\/api\/albums$/, route => route.fulfill({ json: albums }));
    await page.reload();
    const total = page.getByTestId('list-total');
    await expect(total).toHaveText(/^1.?234 total$/);
    await page.getByRole('button', { name: 'LPs', exact: true }).click();
    await expect(total).toHaveText(/^2 of 1.?234$/);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(total).toHaveText("3 total");
    await page.locator('#filter').fill("t");
    await expect(total).toHaveText("2 of 3");
});

test("Compilations have the artist next to each song", async ({ page }) => {
    const header = { name: "Hits", main_artists: ["Various Artists"] };
    const songs = ["Ada", "Mia"].map((artist, i) => ({ path: `Hits/${i}.mp3`, track_number: i + 1, title: `Song ${i}`, artists: [artist], album: "Hits" }));
    await page.route(/\/api\/album\//, route => route.fulfill({ json: { ...header, songs } }));
    // As linked from one of the songs
    await page.goto("/#/albums/Ada/Hits");
    const details = page.getByTestId('album-page');
    await expect(details.getByText("Various Artists").first()).toBeVisible();
    await expect(details.getByText("Ada", { exact: true })).toHaveCount(1);
    await expect(details.getByText("Mia", { exact: true })).toHaveCount(1);
});
