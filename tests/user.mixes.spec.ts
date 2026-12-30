import { test, expect, Page } from '@playwright/test';

const mixes = [
    { path: "Mixes/Morning.mp3", title: "Morning Mix", artists: ["Someone"], album: "Radio", duration: 3723 },
    { path: "Mixes/Evening.m4a", title: "Evening Mix", artists: ["Someone Else"], duration: 1801 },
    { path: "Sets/untitled.flac", artists: ["Nobody"], duration: 5400 },
];

async function openMixes(page: Page, first_songs = mixes) {
    await page.route("**/api/mixes", route => route.fulfill({ json: { paths: mixes.map(m => m.path), first_songs } }));
    await page.goto("/#/albums");
    await page.getByTestId('sidebar').getByTestId('mixes').click();
    await expect(page).toHaveURL(/#\/mixes$/);
}

test("Mixes come from the server, without asking for every song", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    await openMixes(page);
    const rows = page.locator('#main-content').getByTestId('song');
    await expect(rows).toHaveText([/Morning Mix.*1:02:03/s, /Evening Mix.*30:01/s, /Nobody.*1:30:00/s]);
    await expect(page.getByTestId('num-mixes')).toHaveText("3 mixes");
    expect(requests.filter(path => path == "/api/mixes")).toHaveLength(1);
    expect(requests.filter(path => path.startsWith("/api/flatten"))).toEqual([]);
});

test("Mixes can be filtered", async ({ page }) => {
    await openMixes(page);
    const rows = page.locator('#main-content').getByTestId('song');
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
    const rows = page.locator('#main-content').getByTestId('song');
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
