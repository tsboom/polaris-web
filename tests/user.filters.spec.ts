import { test, expect, Page } from '@playwright/test';

const albums = [
    { name: "Old Jazz", main_artists: ["Ann"], year: 1960, genres: ["Jazz"] },
    { name: "New Jazz", main_artists: ["Ben"], year: 2010, genres: ["Jazz", "Soul"] },
    { name: "Techno", main_artists: ["Cat"], year: 2012, genres: ["Techno"] },
    { name: "Undated", main_artists: ["Dan"], genres: ["Techno"] },
];

async function mockCollection(page: Page) {
    await page.route(/\/api\/albums$/, route => route.fulfill({ json: albums.map(({ genres, ...header }) => header) }));
    await page.route(/\/api\/albums\/genres$/, route => route.fulfill({ json: [...albums].reverse() }));
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: ["Jazz", "Soul", "Techno"].map(name => ({ name })) }));
    await page.route(/\/api\/artists$/, route => route.fulfill({
        json: albums.map(({ main_artists: [name], genres }) => ({
            name,
            num_albums_as_performer: 1,
            num_albums_as_additional_performer: 0,
            num_albums_as_composer: 0,
            num_albums_as_lyricist: 0,
            num_songs_by_genre: Object.fromEntries(genres.map(genre => [genre, 1])),
            num_songs: 5,
        })),
    }));
}

test("Albums can be filtered by genre and year", async ({ page }) => {
    await mockCollection(page);
    await page.goto("/#/albums");
    await page.getByRole('button', { name: 'All', exact: true }).click();
    const listed = page.getByTestId('album');
    await expect(listed).toHaveCount(4);

    await page.locator('#filter-genre').fill("jazz");
    await expect(listed).toHaveText([/Old Jazz/, /New Jazz/]);
    await page.locator('#filter-from').fill("2000");
    await expect(listed).toHaveText([/New Jazz/]);
    await page.locator('#filter-genre').fill("soul, techno");
    await expect(listed).toHaveText([/New Jazz/, /Techno/]);
    await page.locator('#filter-to').fill("2010");
    await expect(listed).toHaveText([/New Jazz/]);
    // Nothing happens while a year is being typed
    await page.locator('#filter-to').fill("20");
    await expect(listed).toHaveCount(2);
    await page.locator('#filter').fill("tech");
    await expect(listed).toHaveText([/Techno/]);
});

test("Artists can be filtered by genre and year", async ({ page }) => {
    await mockCollection(page);
    await page.goto("/#/artists");
    await page.getByTestId('artists-display-mode').getByRole('button', { name: 'List' }).click();
    const isListed = async (names: string[]) => {
        for (const [name] of albums.map(a => a.main_artists)) {
            await expect(page.locator('#main-content').getByText(name, { exact: true })).toHaveCount(names.includes(name) ? 1 : 0);
        }
    };
    await isListed(["Ann", "Ben", "Cat", "Dan"]);
    await page.locator('#filter-genre').fill("jazz");
    await isListed(["Ann", "Ben"]);
    await page.locator('#filter-to').fill("1999");
    await isListed(["Ann"]);
    await page.locator('#filter-genre').fill("");
    await page.locator('#filter-to').fill("2010");
    await isListed(["Ann", "Ben"]);
});

test("Genres can be filtered by year", async ({ page }) => {
    await mockCollection(page);
    await page.goto("/#/genres");
    const content = page.locator('#main-content');
    await expect(content.getByText("Techno", { exact: true })).toBeVisible();
    await expect(page.locator('#filter-genre')).toHaveCount(0);
    await page.locator('#filter-to').fill("2010");
    await expect(content.getByText("Techno", { exact: true })).toHaveCount(0);
    await expect(content.getByText("Soul", { exact: true })).toBeVisible();
});

test("Files can be filtered by genre and year", async ({ page }) => {
    const queries: string[] = [];
    await page.route(/\/api\/search\//, route => {
        queries.push(decodeURIComponent(new URL(route.request().url()).pathname.split("/search/")[1]));
        return route.fulfill({ json: { paths: ["Music/Found/Song.mp3"], first_songs: [] } });
    });
    await page.goto("/#/files");
    await page.locator('#filter-genre').fill('jazz, "soul');
    await expect(page.getByRole('treeitem', { name: 'Found' })).toBeVisible();
    await page.locator('#filter-from').fill("1990");
    await expect.poll(() => queries.at(-1)).toBe('(genre % "jazz" || genre % "soul") && year >= 1990');
    await page.locator('#filter').fill("song");
    await expect.poll(() => queries.at(-1)).toBe('path % "song" && (genre % "jazz" || genre % "soul") && year >= 1990');
});

test("Saved playlists can be filtered by genre and year", async ({ page }) => {
    const playlists = [["Calm", "Ambient", 1995], ["Loud", "Metal", 2005]] as const;
    await page.route(/\/api\/playlists$/, route => route.fulfill({
        json: playlists.map(([name, genre]) => ({ name, num_songs_by_genre: { [genre]: 1 }, duration: 60 })),
    }));
    await page.route(/\/api\/playlist\//, route => {
        const [name, genre, year] = playlists.find(([name]) => route.request().url().endsWith(name))!;
        const path = `${name}.mp3`;
        return route.fulfill({
            json: { name, num_songs_by_genre: { [genre]: 1 }, duration: 60, songs: { paths: [path], first_songs: [{ path, year }] } },
        });
    });
    await page.goto("/#/playlists");
    const listed = page.getByTestId('saved-playlist');
    await expect(listed).toHaveCount(2);
    await page.locator('#filter-genre').fill("metal");
    await expect(listed).toHaveText([/Loud/]);
    await page.locator('#filter-genre').fill("");
    await page.locator('#filter-to').fill("2000");
    await expect(listed).toHaveText([/Calm/]);
});

for (const [name, width] of [["small phone", 320], ["phone", 390], ["tablet", 768], ["computer", 1280]] as const) {
    test(`Filters fit on a ${name}`, async ({ page }) => {
        await mockCollection(page);
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/#/artists");
        for (const id of ['filter', 'filter-genre', 'filter-from', 'filter-to']) {
            const content = (await page.locator('#main-content').boundingBox())!;
            await expect(page.locator(`#${id}`)).toBeVisible();
            const box = (await page.locator(`#${id}`).boundingBox())!;
            expect(box.x).toBeGreaterThanOrEqual(content.x);
            expect(box.x + box.width).toBeLessThanOrEqual(content.x + content.width);
        }
    });
}
