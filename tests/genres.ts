import { expect, Page } from '@playwright/test';

/** Turns on these genres in the genre filter, and all others off */
export async function pickGenres(page: Page, genres: string[]) {
    await page.locator('#filter-genre').click();
    const picker = page.getByTestId('genre-picker');
    await expect(picker.getByTestId('genre-option').first()).toBeVisible();
    const clear = picker.getByTestId('clear-genres');
    if (await clear.isEnabled()) {
        await clear.click();
    }
    for (const genre of genres) {
        // Finds kinds of house and techno as well, which are otherwise only listed below House and Techno
        await picker.locator('#find-genre').fill(genre);
        await picker.getByRole('button', { name: genre, exact: true }).click();
    }
    await picker.getByTestId('close-genres').click();
    await expect(picker).toHaveCount(0);
}
