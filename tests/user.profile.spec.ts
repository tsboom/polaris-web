import { test, expect, Page } from '@playwright/test';

import { formatDay } from '../src/format';

const HOUR = 60 * 60 * 1000;

function makeSong(index: number) {
    return { path: `Test/Song ${index}.mp3`, title: `Song ${index}`, artists: ["Tidepool"], album_artists: ["Tidepool"], album: "Drift", duration: 200 };
}

function makePlaylist(name: string, created_at?: number) {
    return { name, created_at, owner: "testUser", is_public: false, description: "", num_songs: 3, duration: 600, num_songs_by_genre: {} };
}

// Stands in for the server. The oldest song is not in the collection anymore.
async function fakeProfile(page: Page, numPlays: number, playlists: any[] = []) {
    const now = Date.now();
    const plays = Array.from({ length: numPlays }, (_, i) => ({ path: makeSong(i).path, played_at: now - (i + 1) * HOUR }));
    const requests: URL[] = [];
    await page.route(/\/api\/history/, route => {
        const url = new URL(route.request().url());
        requests.push(url);
        const before = Number(url.searchParams.get("before") || Infinity);
        const count = Number(url.searchParams.get("count"));
        return route.fulfill({ json: plays.filter(p => p.played_at < before).slice(0, count) });
    });
    await page.route(/\/api\/songs$/, route => {
        const { paths } = route.request().postDataJSON();
        const songs = plays.map((_, i) => makeSong(i)).slice(0, -1).filter(s => paths.includes(s.path));
        return route.fulfill({ json: { songs, not_found: paths.filter((p: string) => !songs.some(s => s.path == p)) } });
    });
    await page.route(/\/api\/playlists$/, route => route.fulfill({ json: playlists }));
    await page.route(/\/api\/playlists\/public$/, route => route.fulfill({
        json: [{ ...makePlaylist("Not mine", now / 1000), owner: "someone else", is_public: true }],
    }));
    return requests;
}

test('days are described in words', () => {
    const now = new Date(2026, 0, 1, 0, 30).getTime();
    expect(formatDay(now, now)).toBe("Today");
    expect(formatDay(now - HOUR, now)).toBe("Yesterday");
    expect(formatDay(now - 25 * HOUR, now)).toBe("Tuesday, December 30, 2025");
    expect(formatDay(new Date(2026, 2, 2).getTime(), new Date(2026, 2, 9).getTime())).toBe("Monday, March 2");
});

test('the profile is above the button to sign out', async ({ page }) => {
    await fakeProfile(page, 1);
    for (const viewport of [{ width: 2560, height: 1440 }, { width: 1280, height: 720 }]) {
        await page.setViewportSize(viewport);
        await page.goto("/#/files");
        const sidebar = page.getByTestId('sidebar');
        const link = sidebar.getByTestId('profile-link');
        const [profile, logout] = await Promise.all([link, sidebar.getByTestId('logout')].map(l => l.boundingBox()));
        expect(profile!.y + profile!.height).toBeLessThanOrEqual(logout!.y + 1);
        await link.click();
        await expect(page).toHaveURL(/#\/profile$/);
        await expect(link).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
    }
});

test('phones have the profile in the settings', async ({ page }) => {
    await fakeProfile(page, 3);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/#/settings/preferences");
    await page.getByTestId('profile-link').click();
    await expect(page).toHaveURL(/#\/profile$/);
    await expect(page.getByTestId('activity-event')).toHaveCount(3);
    await expect(page.getByTestId('logout')).toBeVisible();
    expect(await page.getByTestId('profile').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('shows songs and playlists, most recent first', async ({ page }) => {
    const now = Date.now() / 1000;
    await fakeProfile(page, 4, [makePlaylist("Ancient"), makePlaylist("Older", now - 40 * 24 * 3600), makePlaylist("Newer", now - 1.5 * 3600)]);
    await page.goto("/#/profile");

    await expect(page.getByTestId('profile-playlist').getByRole('link')).toHaveText(["Newer", "Older", "Ancient"]);
    await expect(page.getByTestId('profile-playlist').last()).toContainText("date unknown");
    await expect(page.getByTestId('profile')).not.toContainText("Not mine");

    const events = page.getByTestId('activity-event');
    await expect(events).toHaveCount(6);
    await expect(events.nth(0)).toContainText("Song 0");
    await expect(events.nth(1)).toContainText("Made the playlist Newer");
    await expect(events.nth(2)).toContainText("Song 1");
    await expect(events.nth(5)).toContainText("Made the playlist Older");

    // Songs that are gone have nowhere to lead to
    await expect(events.nth(4)).toContainText("Song 3.mp3");
    await expect(events.nth(4).getByRole('link')).toHaveCount(0);

    await expect(events.nth(0).getByRole('link', { name: 'Tidepool' })).toHaveAttribute('href', /#\/artists\/Tidepool$/);
    await expect(events.nth(0).getByRole('link', { name: 'Drift' })).toHaveAttribute('href', /#\/albums\/Tidepool\/Drift$/);
    await events.nth(0).getByRole('link', { name: 'Song 0' }).click();
    await expect(page).toHaveURL(/#\/songs\/Test(\/|%2F)Song%200\.mp3$/);
});

test('older songs come later', async ({ page }) => {
    const requests = await fakeProfile(page, 60);
    await page.goto("/#/profile");
    const events = page.getByTestId('activity-event');
    await expect(events).toHaveCount(50);
    await page.getByTestId('more-activity').click();
    await expect(events).toHaveCount(60);
    await expect(page.getByTestId('more-activity')).toHaveCount(0);
    // Nothing says whose history this is, since the server only gives people their own
    expect(requests.every(r => [...r.searchParams.keys()].every(k => k == "count" || k == "before"))).toBe(true);
});

test('explains why there is no activity', async ({ page }) => {
    await fakeProfile(page, 0);
    await page.goto("/#/profile");
    await expect(page.getByTestId('no-history')).toBeVisible();
    await expect(page.getByTestId('profile-playlists')).toContainText("You haven't made any playlists yet.");

    // Older servers don't have this
    await page.route(/\/api\/history/, route => route.fulfill({ status: 404 }));
    await page.reload();
    await expect(page.getByTestId('activity')).toContainText("needs a newer version");
    await expect(page.getByTestId('no-history')).toHaveCount(0);
});
