import { test, expect, Page } from '@playwright/test';

import { pickGenres } from './genres';
import { pickYear } from './years';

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
    await pickYear(page, 'from', "2000");
    await expect(listed).toHaveText([/New Jazz/]);
    // Albums need all of the genres
    await pickYear(page, 'from', "");
    await pickGenres(page, ["Jazz", "Soul"]);
    await expect(listed).toHaveText([/New Jazz/]);
    await pickGenres(page, ["Soul", "Techno"]);
    await expect(listed).toHaveCount(0);
    await expect(page.getByText("No albums match this filter.")).toBeVisible();
    await pickGenres(page, ["Techno"]);
    await expect(listed).toHaveText([/Techno/, /Undated/]);
    await pickYear(page, 'from', "2000");
    await expect(listed).toHaveText([/Techno/]);
    await pickYear(page, 'to', "2010");
    await expect(listed).toHaveCount(0);
    await pickYear(page, 'to', "");
    await pickGenres(page, []);
    await expect(listed).toHaveText([/New Jazz/, /Techno/]);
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
    await pickGenres(page, ["Jazz", "Soul"]);
    await isListed(["Ben"]);
    await pickGenres(page, ["Jazz"]);
    await pickYear(page, 'to', "1999");
    await isListed(["Ann"]);
    await pickGenres(page, []);
    await pickYear(page, 'to', "2010");
    await isListed(["Ann", "Ben"]);
});

test("Genres can be filtered by year", async ({ page }) => {
    await mockCollection(page);
    await page.goto("/#/genres");
    const content = page.locator('#main-content');
    await expect(content.getByText("Techno", { exact: true })).toBeVisible();
    await expect(page.locator('#filter-genre')).toHaveCount(0);
    await pickYear(page, 'to', "2010");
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
    await pickYear(page, 'from', "1996");
    await expect.poll(() => queries.at(-1)).toBe('genre = "Jazz" && genre = "Soul" && year >= 1996');
    await page.locator('#filter').fill("song");
    await expect.poll(() => queries.at(-1)).toBe('path % "song" && genre = "Jazz" && genre = "Soul" && year >= 1996');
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
    await pickYear(page, 'to', "2000");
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
    await expect(options).toHaveText(["House", "Jazz", "Techno", "Trip Hop"]);
    await expect(picker.getByTestId('clear-genres')).toBeDisabled();

    await picker.locator('#find-genre').fill("trip-h");
    await expect(options).toHaveText(["Trip Hop"]);
    await picker.locator('#find-genre').fill("");
    const house = picker.getByRole('button', { name: "House", exact: true });
    const { x } = (await picker.boundingBox())!;
    await house.click();
    await expect(house).toHaveAttribute('aria-pressed', "true");
    // Stays below the mouse when the button gets wider
    await expect(button).toHaveText(/House/);
    expect((await picker.boundingBox())!.x).toBe(x);
    await expect(options).toHaveText(["House", "Deep House", "Jazz", "Techno", "Trip Hop"]);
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

const families = ["Acid House", "Deep House", "Dub Techno", "House", "House Music Classics", "Jazz", "Techno"];

test("Kinds of house and techno pop up below House and Techno", async ({ page }) => {
    await mockCollection(page);
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: families.map(name => ({ name })) }));
    await page.goto("/#/artists");
    await page.locator('#filter-genre').click();
    const picker = page.getByTestId('genre-picker');
    const options = picker.getByTestId('genre-option');
    const option = (name: string) => picker.getByRole('button', { name, exact: true });
    const closed = ["House", "House Music Classics", "Jazz", "Techno"];
    await expect(options).toHaveText(closed);
    await option("House").hover();
    await expect(options).toHaveText(["House", "Acid House", "Deep House", "House Music Classics", "Jazz", "Techno"]);
    // They stay while the mouse goes to one of them
    await option("Deep House").click();
    await expect(option("Deep House")).toHaveAttribute('aria-pressed', "true");
    await expect(option("House")).toHaveAttribute('aria-pressed', "false");
    await option("Techno").hover();
    await expect(options).toHaveText(["House", "Deep House", "House Music Classics", "Jazz", "Techno", "Dub Techno"]);
    // Selected genres stay visible
    await picker.locator('#find-genre').hover();
    await expect(options).toHaveText(["House", "Deep House", "House Music Classics", "Jazz", "Techno"]);
    // With a keyboard
    await picker.getByRole('button', { name: "Kinds of Techno" }).press("Enter");
    await expect(options.last()).toHaveText("Dub Techno");
    await picker.getByRole('button', { name: "Kinds of Techno" }).press("Enter");
    await expect(options.last()).toHaveText("Techno");
});

test("The genres page groups kinds of house and techno", async ({ page }) => {
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: families.map(name => ({ name })) }));
    await page.goto("/#/genres");
    const content = page.locator('#main-content');
    await expect(content.getByText("House", { exact: true })).toBeVisible();
    await expect(content.getByText("Deep House", { exact: true })).toHaveCount(0);
    await content.getByText("House", { exact: true }).hover();
    await content.getByText("Deep House", { exact: true }).click();
    await expect(page).toHaveURL(/#\/genres\/Deep%20House$/);
});

test.describe("on a touch screen", () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });
    test("Kinds of house open and close with a tap", async ({ page }) => {
        await page.route(/\/api\/genres$/, route => route.fulfill({ json: families.map(name => ({ name })) }));
        await page.goto("/#/genres");
        const content = page.locator('#main-content');
        const kinds = content.getByRole('button', { name: "Kinds of House" });
        await kinds.tap();
        await expect(content.getByText("Deep House", { exact: true })).toBeVisible();
        await kinds.tap();
        await expect(content.getByText("Deep House", { exact: true })).toHaveCount(0);
    });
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
            await pickYear(page, "from", "1996");
            await pickYear(page, "to", "2004");
            await expectOneLine();
            await expect.poll(() => getWidth('#filter-to')).toBeGreaterThan(75);
            // Phones can take away the focus after a year was chosen
            await page.locator('#filter-to').blur();
            await expect(page.locator('#filter-to')).toBeVisible();
            await page.locator('h2').first().click();
            await expectOneLine();
            if (width < 500) {
                await expect(page.locator('#filter-to')).toHaveCount(0);
            }
        }
    });
}

test("Years go from 1994 to the current one, and start at any", async ({ page }) => {
    await mockCollection(page);
    await page.clock.setFixedTime(new Date("2031-03-01T12:00:00"));
    await page.setViewportSize({ width: 1920, height: 800 });
    await page.goto("/#/artists");
    for (const id of ["from", "to"]) {
        const select = page.locator(`#filter-${id}`);
        await expect(select).toHaveValue("");
        const options = await select.locator('option').allTextContents();
        expect(options).toHaveLength(39);
        expect([options[0], options[1], options.at(-1)]).toEqual(["Any", "1994", "2031"]);
    }

    // The other year makes way
    await pickYear(page, 'to', "2000");
    await pickYear(page, 'from', "2010");
    await expect(page.locator('#filter-to')).toHaveValue("");
    await pickYear(page, 'to', "2010");
    await expect(page.locator('#filter-from')).toHaveValue("2010");
    await pickYear(page, 'to', "2001");
    await expect(page.locator('#filter-from')).toHaveValue("");
});

test("Filters saved by an older version of the page don't break it", async ({ page }) => {
    await mockCollection(page);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => m.type() == 'error' && errors.push(m.text()));
    await page.goto("/#/artists");
    await page.locator('#filter').fill("ann");
    await expect.poll(() => page.evaluate(() => history.state["artists"]?.[1])).toBe("ann");
    await page.evaluate(() => {
        const saved = [...history.state["artists"]];
        saved[saved.length - 1] = { genre: "jazz", from: "19", to: "2004" };
        history.replaceState({ ...history.state, artists: saved }, "");
    });
    await page.getByTestId('sidebar').getByTestId('genres').click();
    await expect(page).toHaveURL(/#\/genres$/);
    await page.goBack();
    await expect(page.locator('#filter')).toHaveValue("ann");
    await expect(page.getByTestId('genre-filter')).toHaveAccessibleName("Genres");
    expect(errors).toEqual([]);
});
