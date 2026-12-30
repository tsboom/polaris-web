import { test, expect, Page } from '@playwright/test';

const header = { name: "Slow", main_artists: ["Someone"], year: 2001 };
const songs = [["Cello", "Zoe"], ["apple", "Mia"], ["Banjo", "Ada"]].map(([title, artist], i) => ({
    path: `Slow/${i + 1}.mp3`, track_number: i + 1, title, artists: [artist], album_artists: ["Someone"], album: "Slow", year: 2001, genres: ["Folk"], duration: 100,
}));

async function openAlbum(page: Page, getAlbum = async () => { }) {
    await page.route(/\/api\/albums\/recent/, route =>
        route.fulfill({ json: new URL(route.request().url()).searchParams.get("offset") == "0" ? [header] : [] }));
    await page.route(/\/api\/album\//, async route => {
        await getAlbum();
        await route.fulfill({ json: { ...header, songs } });
    });
    await page.goto("/#/albums");
    await page.getByTestId('album').getByRole('link', { name: 'Slow' }).click();
    await expect(page).toHaveURL(/#\/albums\/Someone\/Slow$/);
}

test("The name, artist and year of an album don't wait for its songs", async ({ page }) => {
    let finish = () => { };
    const isFinished = new Promise<void>(resolve => finish = resolve);
    await openAlbum(page, () => isFinished);
    const details = page.getByTestId('album-page');
    await expect(details.getByText("Someone").first()).toBeVisible();
    await expect(details.getByText("(2001)").first()).toBeVisible();
    await expect(page.getByText("Cello")).toHaveCount(0);
    finish();
    await expect(page.getByText("Cello")).toBeVisible();
});

test("Comments and labels come from the server at once", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    await page.route("**/api/song_tags", route => route.fulfill({
        json: route.request().postDataJSON().paths.map((path: string) => ({ path, comment: "Nice", label: "Good Label" })),
    }));
    await openAlbum(page);
    await expect(page.getByTestId('album-label').filter({ visible: true })).toContainText("Good Label");
    await expect(page.getByTestId('album-page').getByTestId('song-comment')).toHaveCount(3);
    expect(requests.filter(path => path == "/api/song_tags")).toHaveLength(1);
    expect(requests.filter(path => path.startsWith("/api/audio/"))).toEqual([]);
});

test("Files are still read when the server can't do it", async ({ page }) => {
    await page.route("**/api/song_tags", route => route.fulfill({ status: 404 }));
    const audio = page.waitForRequest(/\/api\/audio\//);
    await openAlbum(page);
    await audio;
});

test("Songs of an album can be sorted by title and artist", async ({ page }) => {
    await openAlbum(page);
    const listed = page.getByTestId('album-page').getByRole('option');
    const sortBy = (key: string) => page.getByTestId('album-sort').getByTestId(`sort-${key}`).click();
    await expect(listed).toHaveText([/Cello/, /apple/, /Banjo/]);
    await sortBy('title');
    await expect(listed).toHaveText([/apple/, /Banjo/, /Cello/]);
    await sortBy('title');
    await expect(listed).toHaveText([/Cello/, /Banjo/, /apple/]);
    await sortBy('artist');
    await expect(listed).toHaveText([/Banjo/, /apple/, /Cello/]);
    await sortBy('track');
    await expect(listed).toHaveText([/Cello/, /apple/, /Banjo/]);
});
