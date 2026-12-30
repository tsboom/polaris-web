import { test, expect, Page } from '@playwright/test';

test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

const songs = ["One", "Two", "Three"].map(title => ({
    path: `Music/${title}.mp3`, title, artists: ["Someone"], album_artists: ["Someone"], album: "Numbers", duration: 2000,
}));
const list = { paths: songs.map(s => s.path), first_songs: songs };

async function expectFullRows(page: Page, rows: string, container: string) {
    const row = page.locator(rows);
    await expect(row).toHaveCount(3);
    const width = await page.locator(container).first().evaluate(e => {
        const { paddingLeft, paddingRight } = getComputedStyle(e);
        return e.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    });
    const menus = page.locator(container).first().getByTestId('row-menu');
    for (let i = 0; i < 3; i++) {
        const box = (await row.nth(i).boundingBox())!;
        const menu = (await menus.nth(i).boundingBox())!;
        expect(Math.abs(box.width - width)).toBeLessThanOrEqual(1);
        expect(menu.x).toBeGreaterThan(box.x);
        expect(menu.x + menu.width).toBeLessThanOrEqual(box.x + box.width + 1);
        // Nothing is covered by the button
        const contentEnd = await row.nth(i).evaluate(e => Math.max(...[...e.children].map(c => c.getBoundingClientRect().right)));
        expect(contentEnd).toBeLessThanOrEqual(menu.x + 1);
    }
}

test("Rows of mixes include their menu button on phones", async ({ page }) => {
    await page.route(/\/api\/mixes$/, route => route.fulfill({ json: list }));
    await page.goto("/#/mixes");
    await expectFullRows(page, '[data-pw="mix"]', '#main-content [role="listbox"]');
    await page.getByTestId('row-menu').first().click();
    await expect(page.getByText("File Properties")).toBeVisible();
});

for (const mode of ["view_headline", "view_list"]) {
    test(`Rows of search results include their menu button on phones (${mode})`, async ({ page }) => {
        await page.route(/\/api\/search\//, route => route.fulfill({ json: list }));
        await page.goto("/#/search");
        await page.locator('#search').fill("numbers");
        await page.locator('#main-content').getByText(mode, { exact: true }).click();
        await expectFullRows(page, '#main-content [data-pw="song"]', '#main-content [role="listbox"]');
    });
}

test("Rows of the playlist include their menu button on phones", async ({ page }) => {
    await page.route(/\/api\/mixes$/, route => route.fulfill({ json: list }));
    await page.goto("/#/mixes");
    for (let i = 0; i < 3; i++) {
        await page.locator('#main-content').getByTestId('row-menu').nth(i).click();
        await page.getByText("Queue", { exact: true }).click();
    }
    await page.getByRole('button', { name: /playlist/i }).filter({ visible: true }).first().click();
    await expectFullRows(page, '[data-pw="playlist-song"] [data-pw="song"]', '[role="listbox"]:has([data-pw="playlist-song"])');
});
