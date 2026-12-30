import { test, expect } from '@playwright/test';

test("Can list all songs by an artist", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByRole('button', { name: 'List' }).click();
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
    await page.getByTestId('artist-display-mode').getByRole('button', { name: 'List' }).click();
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
    await page.getByTestId('artist-display-mode').getByRole('button', { name: 'List' }).click();
    await page.getByTestId('artist-song').filter({ hasText: 'Three Gates' }).getByTestId('queue-song').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(1);
    await expect(page.getByTestId('playlist-song')).toContainText('Three Gates');
});

test("Can browse artists as a grid", async ({ page }) => {
    // Don't depend on third-party services
    await page.route(/wikidata\.org|wikimedia\.org/, route => route.abort());
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByTestId('artists-display-mode').getByRole('button', { name: 'Grid' }).click();
    await page.getByTestId('artist').getByText('Khemmis', { exact: true }).click();
    await expect(page.getByTestId('artist-display-mode')).toBeVisible();
});

test("Album covers don't wait for artist photos", async ({ page }) => {
    // Never answer
    await page.route(/wikidata\.org|wikimedia\.org/, () => { });
    await page.route("**/api/artist/**", async route => {
        const response = await route.fetch();
        const artist = await response.json();
        artist.albums.forEach((a: { artwork?: string }) => a.artwork = "cover.jpg");
        await route.fulfill({ response, json: artist });
    });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>';
    await page.route("**/api/thumbnail/**", route => route.fulfill({ contentType: "image/svg+xml", body: svg }));
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByTestId('artists-display-mode').getByRole('button', { name: 'Grid' }).click();
    await expect(page.getByTestId('artist').getByAltText('Khemmis', { exact: true })).toHaveAttribute('src', /api\/thumbnail/);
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
    await page.getByTestId('artist-display-mode').getByRole('button', { name: 'List' }).click();
    const cell = page.getByTestId('artist-song').getByTitle(title);
    await expect(cell).toBeVisible();
    await expect.poll(() => cell.evaluate(e => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth)).toBe(true);
});

test("Song table columns line up with their headers", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('artist-display-mode').getByRole('button', { name: 'List' }).click();
    await expect(page.getByTestId('artist-song').getByTestId('queue-song')).toHaveCount(5);
    const getOffset = () => page.getByTestId('artist-songs').evaluate(table => {
        const lefts = (e: Element) => [...e.children].map(c => c.getBoundingClientRect().left);
        const header = lefts(table.querySelector('[data-pw=sort-title]')!.closest('.border-b')!);
        const rows = [...table.querySelectorAll('[data-pw=artist-song]')].map(lefts);
        return Math.max(...rows.flatMap(row => row.map((left, i) => Math.abs(left - header[i]))));
    });
    await expect.poll(getOffset).toBeLessThan(1);
});

test("The number of artists is shown", async ({ page }) => {
    const roles = { num_albums_as_performer: 0, num_albums_as_additional_performer: 0, num_albums_as_composer: 0, num_albums_as_lyricist: 0 };
    const artists = [
        { name: "Ada", num_albums_as_performer: 1 },
        { name: "Mia", num_albums_as_performer: 1, num_albums_as_composer: 1 },
        { name: "Zoe", num_albums_as_additional_performer: 2 },
        // Not listed
        { name: "Guest", num_albums_as_additional_performer: 1 },
    ].map(artist => ({ num_songs_by_genre: {}, num_songs: 1, ...roles, ...artist }));
    await page.route(/\/api\/artists$/, route => route.fulfill({ json: artists }));
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('artists').click();
    const total = page.getByTestId('list-total');
    await expect(total).toHaveText("3 total");
    await page.locator('#filter').fill("a");
    await expect(total).toHaveText("2 of 3");
    await page.locator('#filter').fill("");
    await page.getByRole('button', { name: 'Composers' }).click();
    await expect(total).toHaveText("1 total");
});
