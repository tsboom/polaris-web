import { test, expect, Page } from '@playwright/test';

import { pickGenres } from './genres';
import { pickYear } from './years';

const mixes = [
    { path: "Mixes/Morning.mp3", title: "Morning Mix", artists: ["Someone"], album: "Radio", year: 2004, genres: ["House", "Disco"], duration: 3723 },
    { path: "Mixes/Evening.m4a", title: "Evening Mix", artists: ["Someone Else"], year: 2015, duration: 1801 },
    { path: "Sets/untitled.flac", artists: ["Nobody"], duration: 5400 },
];

async function openMixes(page: Page, first_songs = mixes) {
    await page.route("**/api/mixes", route => route.fulfill({ json: { paths: mixes.map(m => m.path), first_songs, guessed_genres: { "Mixes/Evening.m4a": ["Techno"] } } }));
    await page.goto("/#/albums");
    await page.getByTestId('sidebar').getByTestId('mixes').click();
    await expect(page).toHaveURL(/#\/mixes$/);
}

test("Mixes come from the server, without asking for every song", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    await openMixes(page);
    const rows = page.getByTestId('mix');
    await expect(rows).toHaveText([/Nobody.*untitled.*1:30:00/s, /Someone.*Morning Mix.*House.*Disco.*1:02:03/s, /Someone Else.*Evening Mix.*Techno\?.*30:01/s]);
    await expect(page.getByTestId('num-mixes')).toHaveText("3 mixes");
    expect(requests.filter(path => path == "/api/mixes")).toHaveLength(1);
    expect(requests.filter(path => path.startsWith("/api/flatten"))).toEqual([]);
});

test("Genres of mixes are separate tags", async ({ page }) => {
    await openMixes(page);
    const tags = page.getByTestId('mix').filter({ hasText: "Morning Mix" }).getByTestId('genre-tag');
    await expect(tags).toHaveText(["House", "Disco"]);
    await tags.first().click();
    await expect(page).toHaveURL(/#\/genres\/House$/);
});

test("Mixes can be sorted", async ({ page }) => {
    await openMixes(page);
    const rows = page.getByTestId('mix');
    const sortBy = (key: string) => page.getByTestId('mix-sort').getByTestId(`sort-${key}`).click();
    await expect(rows).toHaveText([/Nobody/, /Morning/, /Evening/]);
    await sortBy('artist');
    await expect(rows).toHaveText([/Evening/, /Morning/, /Nobody/]);
    await sortBy('title');
    await expect(rows).toHaveText([/Evening/, /Morning/, /untitled/]);
    await sortBy('title');
    await expect(rows).toHaveText([/untitled/, /Morning/, /Evening/]);
    await sortBy('duration');
    await expect(rows).toHaveText([/Evening/, /Morning/, /untitled/]);
});

test("Mixes can be filtered by genre and year", async ({ page }) => {
    await openMixes(page);
    const rows = page.getByTestId('mix');
    await page.route(/\/api\/genres$/, route => route.fulfill({ json: ["Disco", "House", "Techno"].map(name => ({ name })) }));
    await pickGenres(page, ["Disco"]);
    await expect(rows).toHaveText([/Morning/]);
    await pickGenres(page, ["Disco", "House"]);
    await expect(rows).toHaveText([/Morning/]);
    await pickGenres(page, ["Disco", "Techno"]);
    await expect(rows).toHaveCount(0);
    await pickGenres(page, ["Techno"]);
    await expect(rows).toHaveText([/Evening/]);
    await pickYear(page, 'from', "2010");
    await expect(rows).toHaveText([/Evening/]);
    await pickGenres(page, []);
    await pickYear(page, 'from', "2000");
    await pickYear(page, 'to', "2004");
    await expect(rows).toHaveText([/Morning/]);
});

test("Mixes can be filtered", async ({ page }) => {
    await openMixes(page);
    const rows = page.getByTestId('mix');
    for (const [query, name] of [["evening", /Evening Mix/], ["RADIO", /Morning Mix/], ["sets/", /Nobody/]] as const) {
        await page.locator('#filter').fill(query);
        await expect(rows).toHaveText([name]);
        await expect(page.getByTestId('num-mixes')).toHaveText("1 mix");
    }
    await page.locator('#filter').fill("nothing like this");
    await expect(page.getByText("No mixes match this filter.")).toBeVisible();
    await page.locator('#filter').fill("");
    await expect(rows).toHaveCount(mixes.length);
});

test("Mixes keep their filter when going back", async ({ page }) => {
    await openMixes(page);
    const rows = page.getByTestId('mix');
    await page.locator('#filter').fill("evening");
    await expect(rows).toHaveCount(1);
    // Saved with a short delay
    await expect.poll(() => page.evaluate(() => history.state["mixes"]?.[0])).toBe("evening");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await expect(page).toHaveURL(/#\/albums$/);
    await page.goBack();
    await expect(page.locator('#filter')).toHaveValue("evening");
    await expect(rows).toHaveText([/Evening Mix/]);
    await page.locator('#filter').fill("");
    await expect(rows).toHaveCount(mixes.length);
});

test("Mixes explain when the server is too old", async ({ page }) => {
    await page.route("**/api/mixes", route => route.fulfill({ status: 404 }));
    await page.goto("/#/mixes");
    await expect(page.getByText("needs a newer version of the Polaris server")).toBeVisible();
});

test("Mixes mention collections that are turned off", async ({ page }) => {
    await openMixes(page);
    await expect(page.getByTestId('mix')).toHaveCount(mixes.length);
    await expect(page.getByTestId('hidden-collections')).toHaveCount(0);

    await page.route(/\/api\/collections$/, route => route.fulfill({ json: ["Sets", "Mixes"] }));
    await page.goto("/#/settings/collection");
    await page.getByTestId('visible-collections').getByRole('switch', { name: 'Sets', exact: true }).click();
    await page.goto("/#/mixes");
    await expect(page.getByTestId('hidden-collections')).toContainText("Without Sets, which is turned off");
    await page.getByTestId('hidden-collections').getByRole('link').click();
    await expect(page).toHaveURL(/#\/settings\/collection$/);
});

for (const [width, height] of [[1920, 1080], [1920, 960], [1440, 900], [2560, 1300]] as const) {
    test(`Mixes fill the page at ${width} x ${height}`, async ({ page }) => {
        const paths = Array.from({ length: 17 }, (_, i) => `Sets/Recording ${i + 10}.mp3`);
        // Answers after the page knows its size
        await page.route("**/api/mixes", async route => {
            await new Promise(resolve => setTimeout(resolve, 100));
            await route.fulfill({ json: { paths, first_songs: paths.map(path => ({ path, duration: 3600 })) } });
        });
        await page.setViewportSize({ width, height });
        await page.goto("/#/mixes");
        await expect(page.getByTestId('num-mixes')).toHaveText("17 mixes");
        const rows = page.getByTestId('mix');
        await expect(rows.first()).toBeVisible();
        // Without scrolling, there is a row at the bottom of the list, or all of them are there
        await expect.poll(() => rows.evaluateAll(all => {
            const list = all[0].closest('[role=listbox]')!.getBoundingClientRect();
            return all.length == 17 || all[all.length - 1].getBoundingClientRect().bottom >= list.bottom;
        })).toBe(true);
    });
}
