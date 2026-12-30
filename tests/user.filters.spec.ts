import { test, expect, Page } from '@playwright/test';

import { pickGenres } from './genres';

// Only shows both years when there is space, or while they are being entered
async function fillYear(page: Page, id: "from" | "to", year: string) {
    await expect(page.locator('#filter-from').or(page.getByTestId('open-years'))).toBeVisible();
    // Knows its width by now
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const open = page.getByTestId('open-years');
    if (await open.isVisible()) {
        await open.click();
    }
    await page.locator(`#filter-${id}`).fill(year);
}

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

    await pickGenres(page, ["Jazz"]);
    await expect(listed).toHaveText([/Old Jazz/, /New Jazz/]);
    await fillYear(page, 'from', "2000");
    await expect(listed).toHaveText([/New Jazz/]);
    await pickGenres(page, ["Soul", "Techno"]);
    await expect(listed).toHaveText([/New Jazz/, /Techno/]);
    await fillYear(page, 'to', "2010");
    await expect(listed).toHaveText([/New Jazz/]);
    // Nothing happens while a year is being typed
    await fillYear(page, 'to', "20");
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
    await pickGenres(page, ["Jazz"]);
    await isListed(["Ann", "Ben"]);
    await fillYear(page, 'to', "1999");
    await isListed(["Ann"]);
    await pickGenres(page, []);
    await fillYear(page, 'to', "2010");
    await isListed(["Ann", "Ben"]);
});

test("Genres can be filtered by year", async ({ page }) => {
    await mockCollection(page);
    await page.goto("/#/genres");
    const content = page.locator('#main-content');
    await expect(content.getByText("Techno", { exact: true })).toBeVisible();
    await expect(page.locator('#filter-genre')).toHaveCount(0);
    await fillYear(page, 'to', "2010");
    await expect(content.getByText("Techno", { exact: true })).toHaveCount(0);
    await expect(content.getByText("Soul", { exact: true })).toBeVisible();
});

test("Files can be filtered by genre and year", async ({ page }) => {
    const queries: string[] = [];
    await page.route(/\/api\/search\//, route => {
        queries.push(decodeURIComponent(new URL(route.request().url()).pathname.split("/search/")[1]));
        return route.fulfill({ json: { paths: ["Music/Found/Song.mp3"], first_songs: [] } });
    });
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: ["Jazz", "Soul"].map(name => ({ name })) }));
    await page.goto("/#/files");
    await pickGenres(page, ["Jazz", "Soul"]);
    await expect(page.getByRole('treeitem', { name: 'Found' })).toBeVisible();
    await fillYear(page, 'from', "1990");
    await expect.poll(() => queries.at(-1)).toBe('(genre = "Jazz" || genre = "Soul") && year >= 1990');
    await page.locator('#filter').fill("song");
    await expect.poll(() => queries.at(-1)).toBe('path % "song" && (genre = "Jazz" || genre = "Soul") && year >= 1990');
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
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: ["Ambient", "Metal"].map(name => ({ name })) }));
    await page.goto("/#/playlists");
    const listed = page.getByTestId('saved-playlist');
    await expect(listed).toHaveCount(2);
    await pickGenres(page, ["Metal"]);
    await expect(listed).toHaveText([/Loud/]);
    await pickGenres(page, []);
    await fillYear(page, 'to', "2000");
    await expect(listed).toHaveText([/Calm/]);
});

test("Genres can be turned on and off in a list", async ({ page }) => {
    await mockCollection(page);
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: ["Deep House", "House", "Jazz", "Techno", "Trip Hop"].map(name => ({ name })) }));
    await page.goto("/#/artists");
    const button = page.locator('#filter-genre');
    const picker = page.getByTestId('genre-picker');
    const options = picker.getByTestId('genre-option');
    await expect(picker).toHaveCount(0);
    await button.click();
    await expect(options).toHaveText(["Deep House", "House", "Jazz", "Techno", "Trip Hop"]);
    await expect(picker.getByTestId('clear-genres')).toBeDisabled();

    await picker.locator('#find-genre').fill("trip-h");
    await expect(options).toHaveText(["Trip Hop"]);
    await picker.locator('#find-genre').fill("");
    const house = picker.getByRole('button', { name: "House", exact: true });
    await house.click();
    await expect(house).toHaveAttribute('aria-pressed', "true");
    await expect(picker.getByRole('button', { name: "Deep House" })).toHaveAttribute('aria-pressed', "false");
    await picker.getByRole('button', { name: "Jazz" }).click();
    // Stays open, to choose several
    await expect(button).toHaveText(/House, Jazz/);
    await house.click();
    await expect(house).toHaveAttribute('aria-pressed', "false");
    await expect(button).toHaveText(/Jazz/);
    await expect(button).not.toHaveText(/House/);

    await page.keyboard.press("Escape");
    await expect(picker).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await picker.getByTestId('clear-genres').click();
    await expect(picker.locator('[aria-pressed=true]')).toHaveCount(0);
    await page.locator('#main-content').click({ position: { x: 5, y: 5 } });
    await expect(picker).toHaveCount(0);
});

for (const [name, width, rows] of [["phone", 390, 20], ["computer", 1280, 10]] as const) {
    test(`Many genres are visible at once on a ${name}`, async ({ page }) => {
        await mockCollection(page);
        const names = [...Array(60)].map((_, i) => `Genre ${i + 1}`);
        await page.route(/\/api\/genres$/, route => route.fulfill({ json: names.map(name => ({ name })) }));
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/#/artists");
        await page.locator('#filter-genre').click();
        const options = page.getByTestId('genre-option');
        await expect(options).toHaveCount(60);
        const tops = await options.evaluateAll(all => all.map(e => Math.round(e.getBoundingClientRect().top)));
        expect(new Set(tops).size).toBeLessThanOrEqual(rows);
        const box = (await page.getByTestId('genre-picker').boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y + box.height).toBeLessThanOrEqual(800);
    });
}

for (const [name, width] of [["small phone", 320], ["phone", 390], ["tablet", 768], ["computer", 1280], ["large computer", 1920]] as const) {
    test(`Filters share one line on a ${name}`, async ({ page }) => {
        await mockCollection(page);
        await page.setViewportSize({ width, height: 800 });
        const bar = page.getByTestId('filter-bar');
        const expectOneLine = () => expect.poll(() => bar.evaluate(e => {
            const outer = e.getBoundingClientRect();
            const boxes = [...e.children].map(c => c.getBoundingClientRect());
            return outer.height <= 44 && outer.right <= innerWidth && e.scrollWidth <= e.clientWidth
                && boxes.every((b, i) => b.left >= (i ? boxes[i - 1].right : outer.left) - 0.5 && b.right <= outer.right + 0.5);
        })).toBe(true);
        const getWidth = (id: string) => page.locator(id).evaluate(e => e.getBoundingClientRect().width);
        for (const path of ["artists", "albums", "files"]) {
            await page.goto(`/#/${path}`);
            if (path == "albums") {
                await page.getByRole('button', { name: 'All', exact: true }).click();
            }
            await expect(page.locator('#filter')).toBeVisible();
            await expectOneLine();
            await pickGenres(page, ["Jazz", "Techno", "Soul"]);
            await expectOneLine();
            await fillYear(page, "from", "1990");
            await fillYear(page, "to", "2004");
            await expectOneLine();
            await expect.poll(() => getWidth('#filter-to')).toBeGreaterThan(50);
            await page.locator('#filter-to').blur();
            await expectOneLine();
        }
    });
}
