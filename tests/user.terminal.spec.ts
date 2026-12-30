import { test, expect } from '@playwright/test';

test("keys open pages, but not while typing", async ({ page }) => {
    await page.goto("/#/albums");
    await expect(page.getByTestId('status-bar')).toBeVisible();
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/#\/files$/);

    await page.locator('#filter').click();
    await page.keyboard.type('m3');
    await expect(page.locator('#filter')).toHaveValue('m3');
    await expect(page).toHaveURL(/#\/files$/);

    await page.keyboard.press('Escape');
    await page.keyboard.press('3');
    await expect(page).toHaveURL(/#\/artists$/);
});

test("single-key shortcuts can be turned off", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await page.getByTestId('single-key-shortcuts').getByRole('switch').click();
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/#\/settings\/preferences$/);
    await page.getByTestId('single-key-shortcuts').getByRole('switch').click();
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/#\/files$/);
});

test("lists the shortcuts", async ({ page }) => {
    await page.goto("/#/albums");
    await expect(page.getByTestId('status-bar')).toBeVisible();
    await page.keyboard.press('?');
    await expect(page.getByTestId('shortcut-help')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('shortcut-help')).toBeHidden();
});

test("art can be hidden", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await expect(page.locator('.art').first()).toBeVisible();
    await page.getByTestId('show-art').getByRole('switch').click();
    await expect(page.locator('.art')).toHaveCount(0);
});

test("the page and the playlist can be reached with the keyboard", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await expect(page.getByTestId('sidebar')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
    await expect(page.getByTestId('playlist-songs').getByRole('listbox')).toHaveAttribute('tabindex', '0');
});

test("a theme that no longer exists is replaced", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await page.evaluate(() => {
        const { name } = JSON.parse(localStorage.getItem('current_user')!);
        localStorage.setItem(`${name}.theme`, 'gone');
    });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-polaris-style', 'terminal');
    await expect(page.getByTestId('ghost')).toBeVisible();
});

test("choices in a dropdown are readable, also under the mouse", async ({ page }) => {
    await page.goto("/#/albums");
    await page.getByTestId('playlist-panel').locator('[aria-haspopup=listbox]').click();
    const options = page.getByTestId('playlist-panel').locator('[role=listbox] > [role=option]');
    for (let i = 0; i < await options.count(); i++) {
        await options.nth(i).hover();
        const contrasts = await options.evaluateAll(elements => {
            const luminance = (color: string) => {
                const [r, g, b] = color.match(/[\d.]+/g)!.map(Number)
                    .map(v => v / 255)
                    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const isTransparent = (color: string) => color == "transparent" || /, 0\)$/.test(color);
            return elements.map(element => {
                const background = [element, element.parentElement!]
                    .map(e => getComputedStyle(e).backgroundColor).find(c => !isTransparent(c))!;
                const [dark, light] = [getComputedStyle(element.querySelector("span")!).color, background]
                    .map(luminance).sort((a, b) => a - b);
                return (light + 0.05) / (dark + 0.05);
            });
        });
        expect(Math.min(...contrasts)).toBeGreaterThan(4.5);
    }
});

test("missing covers have a ghost that fits, or an icon in other themes", async ({ page }) => {
    await page.route(/\/api\/thumbnail\//, route => route.fulfill({ status: 404 }));
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    const ghost = page.getByTestId('album').first().getByTestId('missing-image').locator('pre:visible');
    await expect(ghost).toHaveCount(1);
    const [inner, outer] = [await ghost.boundingBox(), await page.getByTestId('album').first().getByTestId('missing-image').boundingBox()];
    expect(inner!.width).toBeLessThan(outer!.width);
    expect(inner!.width).toBeGreaterThan(outer!.width / 2);
    expect(inner!.height).toBeLessThan(outer!.height);

    // The covers in the playlist are too small for a ghost
    await page.getByTestId('album').first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('play-all').click();
    const small = page.getByTestId('playlist-song').first().getByTestId('missing-image');
    await expect(small).toBeVisible();
    await expect(small.locator('pre')).toBeHidden();
    await page.getByTestId('sidebar').getByTestId('albums').click();

    await page.evaluate(() => localStorage.setItem('testUser.theme', 'dark'));
    await page.reload();
    await expect(page.getByTestId('album').first().getByTestId('missing-image')).toBeVisible();
    await expect(page.locator('.art-ghost')).toHaveCount(0);
});

test("the number of each page is in front of its name", async ({ page }) => {
    await page.goto("/");
    const item = page.getByTestId('sidebar').getByTestId('files');
    const [number, name] = [await item.locator('kbd').boundingBox(), await item.getByText('Files').boundingBox()];
    expect(number!.x + number!.width).toBeLessThan(name!.x);
});
