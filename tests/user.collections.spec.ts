import { test, expect, Page } from '@playwright/test';

const names = ["First", "Second", "Música"];

async function mockCollections(page: Page) {
    await page.route(/\/api\/collections$/, route => route.fulfill({ json: names }));
    await page.route(/\/api\/artists$/, route => {
        const hidden: string[] = JSON.parse(route.request().headers()["x-hidden-collections"] || "[]");
        return route.fulfill({
            json: names.filter(name => !hidden.includes(name)).map(name => ({
                name: `${name} Artist`,
                num_albums_as_performer: 1,
                num_albums_as_additional_performer: 0,
                num_albums_as_composer: 0,
                num_albums_as_lyricist: 0,
                num_songs_by_genre: {},
                num_songs: 5,
            })),
        });
    });
}

function setAdmin(page: Page, isAdmin: boolean) {
    return page.addInitScript(isAdmin => {
        const user = JSON.parse(localStorage.getItem("current_user")!);
        localStorage.setItem("current_user", JSON.stringify({ ...user, isAdmin }));
    }, isAdmin);
}

const getToggle = (page: Page, name: string) => page.getByTestId('visible-collections').getByRole('switch', { name, exact: true });
const getArtist = (page: Page, name: string) => page.locator('#main-content').getByText(`${name} Artist`, { exact: true });

test("Collections can be turned off and on again", async ({ page }) => {
    await mockCollections(page);
    await page.goto("/#/artists");
    for (const name of names) {
        await expect(getArtist(page, name)).toBeVisible();
    }

    await page.goto("/#/settings/collection");
    await getToggle(page, "First").click();
    await getToggle(page, "Música").click();
    await expect(getToggle(page, "First")).not.toBeChecked();
    // The last one stays on
    await getToggle(page, "Second").click({ force: true });
    await expect(getToggle(page, "Second")).toBeChecked();

    // Neither does the previous list come back from the browser history
    await page.goBack();
    await expect(getArtist(page, "Second")).toBeVisible();
    await expect(getArtist(page, "First")).toHaveCount(0);
    await expect(getArtist(page, "Música")).toHaveCount(0);

    await page.reload();
    await expect(getArtist(page, "Second")).toBeVisible();
    await expect(getArtist(page, "First")).toHaveCount(0);

    await page.goto("/#/settings/collection");
    await page.getByTestId('show-all-collections').click();
    await expect(getToggle(page, "First")).toBeChecked();
    await expect(page.getByTestId('show-all-collections')).toHaveCount(0);
    await page.goto("/#/artists");
    await expect(getArtist(page, "First")).toBeVisible();
});

test("Users who aren't administrators can choose collections but not edit them", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    await setAdmin(page, false);
    await mockCollections(page);
    await page.goto("/#/settings");
    await page.getByTestId('collection').click();
    await expect(getToggle(page, "First")).toBeChecked();
    await expect(page.getByTestId('add-source')).toHaveCount(0);
    await expect(page.getByTestId('users')).toHaveCount(0);
    expect(requests.filter(path => /mount_dirs|index_status|api\/settings/.test(path))).toEqual([]);
});

test("Each user has their own choice of collections", async ({ page }) => {
    await mockCollections(page);
    await page.goto("/#/settings/collection");
    await getToggle(page, "First").click();
    await page.evaluate(() => {
        const user = JSON.parse(localStorage.getItem("current_user")!);
        localStorage.setItem("current_user", JSON.stringify({ ...user, name: "someone else" }));
    });
    await page.reload();
    await expect(getToggle(page, "First")).toBeChecked();
});
