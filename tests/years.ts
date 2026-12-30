import { expect, Page } from '@playwright/test';

/** Chooses the first or last year of the filter, or any year when empty */
export async function pickYear(page: Page, id: "from" | "to", year: string) {
    // Only shows both years when there is space, or while they are being chosen
    await expect(page.locator('#filter-from').or(page.getByTestId('open-years'))).toBeVisible();
    // Knows its width by now
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const open = page.getByTestId('open-years');
    if (await open.isVisible()) {
        await open.click();
    }
    await page.locator(`#filter-${id}`).selectOption(year);
}
