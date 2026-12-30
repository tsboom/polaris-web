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
    await expect(page.getByTestId('rabbit')).toBeVisible();
});
