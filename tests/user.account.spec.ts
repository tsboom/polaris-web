import { test, expect, Page, Route } from '@playwright/test';

import { checkPassword } from '../src/password';

const isStrong = (password: string) => checkPassword(password, "alice").every(r => r.isMet);

test('passwords need to be long and hard to guess', () => {
    for (const password of ["quiet-harbor-7", "correct horse battery", "Zq8!vn2#Lk"]) {
        expect(isStrong(password), password).toBe(true);
    }
    for (const password of ["", "short-1", "onlyletters", "9081726354", "aaaaaaaaa1", "Password2026", "my-Alice-2026"]) {
        expect(isStrong(password), password).toBe(false);
    }
});

// Stands in for the server, so that the account used by other tests keeps its password
async function fakeAccount(page: Page) {
    const account = { username: "someone", display_name: undefined as string | undefined };
    const requests: any[] = [];
    await page.route("**/api/account", route => route.fulfill({ json: account }));
    await page.route("**/api/account/display_name", route => {
        const { display_name } = route.request().postDataJSON();
        if (display_name == "Taken") {
            return route.fulfill({ status: 409 });
        }
        account.display_name = display_name || undefined;
        return route.fulfill({ status: 200 });
    });
    await page.route("**/api/account/password", async route => {
        const change = route.request().postDataJSON();
        requests.push(change);
        if (change.current_password != "old password") {
            return route.fulfill({ status: 403 });
        }
        const { authToken } = await page.evaluate(() => JSON.parse(localStorage.getItem("current_user")!));
        // Still valid, but a different address for the song
        return route.fulfill({ json: { username: "someone", token: authToken + "#", is_admin: false } });
    });
    return requests;
}

test('can choose a display name', async ({ page }) => {
    await fakeAccount(page);
    for (const viewport of [{ width: 1440, height: 900 }, { width: 360, height: 740 }]) {
        await page.setViewportSize(viewport);
        await page.goto("/#/settings/preferences");
        await page.getByTestId('account').click();
        const tabs = page.getByTestId('account').locator('..');
        expect(await tabs.evaluate(e => e.offsetHeight - e.clientHeight), "no scrollbar").toBe(0);
        const input = page.getByLabel('Display name');
        const save = page.getByTestId('save-name');
        await expect(save).toBeDisabled();
        await input.fill('Taken');
        await save.click();
        await expect(page.getByRole('alert').filter({ hasText: 'already uses this name' })).toBeVisible();
        await input.fill(`Sam ${viewport.width}`);
        await save.click();
        await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
        await page.reload();
        await expect(input).toHaveValue(`Sam ${viewport.width}`);
    }
});

// Songs in the test collection are over before anything can interrupt them
function fulfillSilence(route: Route) {
    const [rate, seconds] = [8000, 60];
    const audio = Buffer.alloc(44 + rate * seconds, 128);
    audio.write("RIFF", 0);
    audio.writeUInt32LE(audio.length - 8, 4);
    audio.write("WAVEfmt ", 8);
    audio.writeUInt32LE(16, 16);
    audio.writeUInt16LE(1, 20); // PCM
    audio.writeUInt16LE(1, 22); // Mono
    audio.writeUInt32LE(rate, 24);
    audio.writeUInt32LE(rate, 28);
    audio.writeUInt16LE(1, 32);
    audio.writeUInt16LE(8, 34);
    audio.write("data", 36);
    audio.writeUInt32LE(audio.length - 44, 40);

    const [, first, last] = /bytes=(\d+)-(\d*)/.exec(route.request().headers()["range"] || "bytes=0-")!;
    const start = Number(first);
    const end = Math.min(last ? Number(last) : Infinity, audio.length - 1);
    return route.fulfill({
        status: 206,
        body: audio.subarray(start, end + 1),
        headers: { "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${audio.length}` },
    });
}

test('can change password without interrupting the song', async ({ page }) => {
    const requests = await fakeAccount(page);
    await page.route(/\/api\/audio\//, route => fulfillSilence(route));
    await page.goto("/#/albums");
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    const audio = page.locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.5);
    const before = await audio.evaluate((a: HTMLAudioElement) => ({ src: a.src, time: a.currentTime }));

    await page.goto("/#/settings/account");
    const save = page.getByTestId('save-password');
    const fill = async (current: string, next: string, again: string) => {
        await page.getByLabel('Current password').fill(current);
        await page.getByLabel('New password', { exact: true }).fill(next);
        await page.getByLabel('New password again').fill(again);
    };
    await fill('old password', 'secret', 'secret');
    await expect(save).toBeDisabled();
    await fill('old password', 'quiet-harbor-7', 'quiet-harbor-8');
    await expect(page.getByText('do not match')).toBeVisible();
    await expect(save).toBeDisabled();
    await fill('wrong', 'quiet-harbor-7', 'quiet-harbor-7');
    await save.click();
    await expect(page.getByRole('alert').filter({ hasText: 'current password is not correct' })).toBeVisible();

    await fill('old password', 'quiet-harbor-7', 'quiet-harbor-7');
    await save.click();
    await expect(page.getByRole('status').filter({ hasText: 'Password changed' })).toBeVisible();
    await expect(page.getByLabel('Current password')).toHaveValue('');
    expect(requests).toEqual([
        { current_password: 'wrong', new_password: 'quiet-harbor-7' },
        { current_password: 'old password', new_password: 'quiet-harbor-7' },
    ]);

    // Still signed in, and the song goes on from the same place with the new address
    await expect(page).toHaveURL(/#\/settings\/account$/);
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.src)).not.toBe(before.src);
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => !a.paused && a.readyState > 2 && a.playbackRate)).toBe(1);
    expect(await audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThanOrEqual(before.time);
});

test('display names are shown instead of usernames', async ({ page }) => {
    await fakeAccount(page);
    await page.route("**/api/listening", route => route.fulfill({ json: [{ username: "robin", display_name: "Robin H." }, { username: "sam" }] }));
    await page.route("**/api/playlists/public", route => route.fulfill({
        json: [{ name: "Forest", owner: "robin", owner_display_name: "Robin H.", is_public: true, description: "", num_songs: 1, duration: 60, num_songs_by_genre: {} }],
    }));
    await page.goto("/#/playlists");
    await expect(page.getByTestId('saved-playlist').filter({ hasText: 'Forest' })).toContainText('Robin H.');
    await page.getByTestId('listeners').getByRole('button').click();
    await expect(page.getByTestId('listener')).toContainText(['Robin H.', 'sam']);
    // Older servers have no accounts to edit
    await page.unroute("**/api/account");
    await page.route("**/api/account", route => route.fulfill({ status: 404 }));
    await page.goto("/#/settings/preferences");
    await page.reload();
    await expect(page.getByTestId('preferences')).toBeVisible();
    await expect(page.getByTestId('account')).toHaveCount(0);
});

test('tabs of the settings do not move while the account loads', async ({ page }) => {
    let answer = () => { };
    const isAnswered = new Promise<void>(resolve => answer = resolve);
    await page.route("**/api/account", async route => {
        await isAnswered;
        await route.fulfill({ json: { username: "someone" } });
    });
    await page.goto("/#/settings/preferences");
    const tab = page.getByTestId('collection');
    const before = await tab.boundingBox();
    const response = page.waitForResponse("**/api/account");
    answer();
    await response;
    await expect(page.getByTestId('account')).toBeVisible();
    expect(await tab.boundingBox()).toEqual(before);
});

test('servers without accounts have no tab for them', async ({ page }) => {
    await page.route("**/api/account", route => route.fulfill({ status: 404 }));
    await page.goto("/#/settings/preferences");
    await expect(page.getByTestId('collection')).toBeVisible();
    await expect(page.getByTestId('account')).toHaveCount(0);
});
