import { test, expect, Page } from '@playwright/test';

const SECONDS = 4;
const queue = ['Test/Queue/1.wav', 'Test/Queue/2.wav'];
const library = ['Test/Library/7.wav', 'Test/Library/8.wav', 'Test/Library/9.wav'];

function makeSilence(): Buffer {
    const rate = 8000;
    const size = SECONDS * rate;
    const wav = Buffer.alloc(44 + size, 128);
    wav.write('RIFF', 0);
    wav.writeUInt32LE(36 + size, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(rate, 24);
    wav.writeUInt32LE(rate, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(size, 40);
    return wav;
}
const silence = makeSilence();

async function serveSongs(page: Page, listLibrary: () => Promise<string[] | undefined>) {
    await page.route('**/api/song_tags', route => route.fulfill({ status: 404 }));
    await page.route('**/api/flatten', async route => {
        const paths = await listLibrary();
        return paths ? route.fulfill({ json: { paths, first_songs: [] } }) : route.fulfill({ status: 500 });
    });
    await page.route('**/api/songs', route => {
        const requested: string[] = route.request().postDataJSON().paths;
        return route.fulfill({
            json: { songs: requested.map(path => ({ path, title: `Song ${path.match(/\d/)}`, artists: ['Nobody'], duration: SECONDS })), not_found: [] },
        });
    });
    await page.route(/\/api\/audio\//, route => {
        const [, first, last] = /bytes=(\d+)-(\d*)/.exec(route.request().headers()['range'] || 'bytes=0-')!;
        const start = Number(first);
        const end = Math.min(last ? Number(last) : Infinity, silence.length - 1);
        return route.fulfill({
            status: 206,
            body: silence.subarray(start, end + 1),
            headers: { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${silence.length}` },
        });
    });
}

// Opens the page while the last song of the playlist is playing
async function playLastSong(page: Page, state: { [key: string]: string | number } = {}) {
    await page.goto('/');
    await expect(page.getByTestId('player')).toBeVisible();
    await page.evaluate(({ queue, state }) => {
        const values = { playlist: JSON.stringify(queue), currentTrackIndex: queue.length - 1, elapsedSeconds: 0, playingAt: Date.now(), ...state };
        for (const [key, value] of Object.entries(values)) {
            localStorage.setItem(`testUser.${key}`, String(value));
        }
    }, { queue, state });
    await page.reload();
    await expect.poll(() => isPaused(page)).toBe(false);
}

const isPaused = (page: Page) => page.evaluate(() => document.querySelector('audio')?.paused);

test.use({
    launchOptions: async ({ launchOptions, defaultBrowserType }, use) => use(defaultBrowserType == 'firefox'
        ? { ...launchOptions, firefoxUserPrefs: { 'media.autoplay.default': 0 } }
        : { ...launchOptions, args: [...launchOptions.args || [], '--autoplay-policy=no-user-gesture-required'] }),
});

test.describe.configure({ timeout: 30_000 });

test('random songs play after the playlist, which stays as it was', async ({ page }) => {
    await serveSongs(page, async () => library);
    await playLastSong(page);
    await expect(page).toHaveTitle('Nobody - Song 2');
    await expect(page).toHaveTitle(/Song [789]/, { timeout: 10_000 });
    await expect.poll(() => isPaused(page)).toBe(false);
    const first = await page.title();
    await expect(page).not.toHaveTitle(first, { timeout: 10_000 });
    await expect(page).toHaveTitle(/Song [789]/);
    await expect.poll(() => isPaused(page)).toBe(false);
    await expect(page.getByTestId('playlist-song')).toHaveCount(2);
});

test('the songs in the playlist come first', async ({ page }) => {
    await serveSongs(page, async () => library);
    await playLastSong(page, { currentTrackIndex: 0 });
    await expect(page).toHaveTitle('Nobody - Song 1');
    await expect(page).toHaveTitle('Nobody - Song 2', { timeout: 10_000 });
    await expect(page).toHaveTitle(/Song [789]/, { timeout: 10_000 });
});

test('a random song also follows a single song without a playlist', async ({ page }) => {
    await serveSongs(page, async () => library);
    await playLastSong(page, { playlist: '[]', currentTrackIndex: -1, songOutsidePlaylist: 'Test/Alone/5.wav' });
    await expect(page).toHaveTitle('Nobody - Song 5');
    await expect(page).toHaveTitle(/Song [789]/, { timeout: 10_000 });
});

test('the next button skips to a random song, and previous goes back', async ({ page }) => {
    await serveSongs(page, async () => library);
    await playLastSong(page);
    await page.getByTestId('next').click();
    await expect(page).toHaveTitle(/Song [789]/, { timeout: 2000 });
    await page.getByTestId('previous').click();
    await expect(page).toHaveTitle('Nobody - Song 2');
});

for (const [order, next] of [['repeat-all', 'Song 1'], ['repeat-track', 'Song 2']]) {
    test(`no random songs with ${order}`, async ({ page }) => {
        let numRequests = 0;
        await serveSongs(page, async () => { numRequests += 1; return library; });
        await playLastSong(page, { playbackOrder: order });
        await page.waitForTimeout(1000 * (SECONDS + 1));
        await expect(page).toHaveTitle(`Nobody - ${next}`);
        expect(await isPaused(page)).toBe(false);
        expect(numRequests).toBe(0);
    });
}

test('waits for the server when it is slow to list the library', async ({ page }) => {
    await serveSongs(page, async () => {
        await new Promise(resolve => setTimeout(resolve, 1000 * (SECONDS + 2)));
        return library;
    });
    await playLastSong(page);
    await expect(page).toHaveTitle(/Song [789]/, { timeout: 15_000 });
    await expect.poll(() => isPaused(page)).toBe(false);
});

test('music stops when the library can not be listed', async ({ page }) => {
    await serveSongs(page, async () => undefined);
    await playLastSong(page);
    await expect.poll(() => isPaused(page), { timeout: 10_000 }).toBe(true);
    await page.waitForTimeout(1000);
    await expect(page).toHaveTitle('Nobody - Song 2');
    expect(await page.evaluate(() => localStorage.getItem('testUser.playingAt'))).toBe('0');
});
