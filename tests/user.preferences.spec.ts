import { test, expect, Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('settings').click();
    await page.getByTestId('preferences').click();
});

const crankAccentColor = async function (page: Page) {
    const hueSlider = await page.getByTestId('accent-hue');
    await hueSlider.getByTestId('knob').hover();
    await page.mouse.down();
    await hueSlider.hover({ force: true, position: { x: 500, y: 0 } });
    await page.mouse.up();

    const saturationSlider = await page.getByTestId('accent-saturation');
    await saturationSlider.getByTestId('knob').hover();
    await page.mouse.down();
    await saturationSlider.hover({ force: true, position: { x: 500, y: 0 } });
    await page.mouse.up();
}

test("can change theme", async ({ page }) => {
    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Light', { exact: true }).last().click();
    await expect(page.getByTestId('sidebar')).toHaveCSS("background-color", "rgb(255, 255, 255)");

    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Dark', { exact: true }).last().click();
    await expect(page.getByTestId('sidebar')).toHaveCSS("background-color", "rgb(24, 24, 27)");
});

test("can change accent palette", async ({ page }) => {
    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Dark', { exact: true }).last().click();
    await crankAccentColor(page);
    await expect(page.getByTestId('swatch').last()).toHaveCSS("background-color", "rgb(150, 0, 0)");
});

test("theme choice persists on reload", async ({ page }) => {
    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Light', { exact: true }).last().click();
    await expect(page.getByTestId('sidebar')).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await page.reload();
    await expect(page.getByTestId('sidebar')).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("can reset theme", async ({ page }) => {
    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Light', { exact: true }).last().click();
    await crankAccentColor(page);

    await page.getByTestId('reset-color-scheme').click();
    await expect(page.getByTestId('sidebar')).toHaveCSS("background-color", "rgb(25, 21, 41)");
    await expect(page.locator('html')).toHaveAttribute('data-polaris-style', 'terminal');
});

test("scrollbars match the theme", async ({ page }) => {
    const root = page.locator('html');
    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Light', { exact: true }).last().click();
    await expect(root).toHaveCSS("color-scheme", "light");
    await expect(root).toHaveCSS("scrollbar-color", "rgb(156, 163, 175) rgba(0, 0, 0, 0)");

    await page.getByTestId('theme').click();
    await page.getByTestId('theme').getByText('Brown').last().click();
    await expect(root).toHaveCSS("color-scheme", "dark");
    await expect(root).toHaveCSS("scrollbar-color", "rgb(120, 113, 108) rgba(0, 0, 0, 0)");
});

test("Checkboxes are boxes that get filled in", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    const checkbox = page.getByTestId('single-key-shortcuts').getByRole('switch');
    const getLook = () => checkbox.evaluate(e => {
        const [box, mark] = ["::before", "::after"].map(part => getComputedStyle(e, part));
        return { text: box.content, isSquare: box.width == box.height, isFilled: box.backgroundColor != "rgba(0, 0, 0, 0)", hasMark: mark.content != "none" };
    });
    await expect(checkbox).toHaveAttribute('aria-checked', 'true');
    expect(await getLook()).toEqual({ text: '""', isSquare: true, isFilled: true, hasMark: true });
    await checkbox.click();
    await expect(checkbox).toHaveAttribute('aria-checked', 'false');
    expect(await getLook()).toEqual({ text: '""', isSquare: true, isFilled: false, hasMark: false });
});
