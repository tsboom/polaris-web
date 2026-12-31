import { test, expect, Page } from '@playwright/test';

const paths = ['Test/Resume/1.wav', 'Test/Resume/2.wav', 'Test/Resume/3.wav'];

// Five minutes of silence
function makeSilence(): Buffer {
    const rate = 8000;
    const size = 300 * rate;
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

let isServerDown = false;

async function serveSongs(page: Page) {
    await page.route('**/api/song_tags', route => route.fulfill({ status: 404 }));
    await page.route('**/api/songs', route => {
        const requested: string[] = route.request().postDataJSON().paths;
        return route.fulfill({
            json: { songs: requested.map(path => ({ path, title: `Song ${path.match(/\d/)}`, artists: ['Nobody'], duration: 300 })), not_found: [] },
        });
    });
    await page.route(/\/api\/audio\//, route => {
        if (isServerDown) {
            return route.abort('connectionrefused');
        }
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

// Leaves the page as if it had closed a moment ago
async function interrupt(page: Page, state: { [key: string]: string | number }) {
    await page.goto('/');
    await expect(page.getByTestId('player')).toBeVisible();
    await page.evaluate(({ paths, state }) => {
        const values = { playlist: JSON.stringify(paths), currentTrackIndex: 1, elapsedSeconds: 100, playingAt: Date.now(), ...state };
        for (const [key, value] of Object.entries(values)) {
            localStorage.setItem(`testUser.${key}`, String(value));
        }
    }, { paths, state });
    await page.reload();
}

const getAudio = (page: Page) => page.evaluate(() => {
    const audio = document.querySelector('audio'); // Not there while the page loads
    return { paused: audio?.paused, seconds: audio?.currentTime ?? 0 };
});

async function expectPlayingFrom(page: Page, path: string, seconds: number) {
    await expect(page).toHaveTitle(`Nobody - Song ${path.match(/\d/)}`);
    await expect.poll(async () => (await getAudio(page)).paused).toBe(false);
    const start = (await getAudio(page)).seconds;
    await expect.poll(async () => (await getAudio(page)).seconds, { timeout: 8000 }).toBeGreaterThan(Math.max(start, seconds) + 0.2);
    expect((await getAudio(page)).seconds).toBeLessThan(seconds + 20);
}

// Lets the page play sound without a click
test.use({
    launchOptions: async ({ launchOptions, defaultBrowserType }, use) => use(defaultBrowserType == 'firefox'
        ? { ...launchOptions, firefoxUserPrefs: { 'media.autoplay.default': 0 } }
        : { ...launchOptions, args: [...launchOptions.args || [], '--autoplay-policy=no-user-gesture-required'] }),
});

test.beforeEach(async ({ page }) => {
    isServerDown = false;
    await serveSongs(page);
});

test('music continues by itself after the page was interrupted', async ({ page }) => {
    await interrupt(page, {});
    await expectPlayingFrom(page, paths[1], 100);
    await page.reload();
    await expectPlayingFrom(page, paths[1], 100);
    await expect(page.getByTestId('playlist-song')).toHaveCount(3);
});

test('music that was paused stays paused, at the same position', async ({ page }) => {
    await interrupt(page, {});
    await expectPlayingFrom(page, paths[1], 100);
    await page.getByTestId('toggle-playback').click();
    await page.reload();
    await expect.poll(async () => (await getAudio(page)).seconds).toBeGreaterThan(99);
    await page.waitForTimeout(1000);
    expect((await getAudio(page)).paused).toBe(true);
    await expect(page.getByTestId('playback-notice')).toBeHidden();
});

test('music from long ago does not start by itself', async ({ page }) => {
    await interrupt(page, { playingAt: Date.now() - 2 * 3600 * 1000 });
    await expect.poll(async () => (await getAudio(page)).seconds).toBe(100);
    await page.waitForTimeout(1000);
    expect((await getAudio(page)).paused).toBe(true);
});

test('a song from outside the playlist also continues, and then the playlist', async ({ page }) => {
    await interrupt(page, { songOutsidePlaylist: 'Test/Resume/9.wav' });
    await expectPlayingFrom(page, 'Test/Resume/9.wav', 100);
    await page.getByTestId('next').click();
    await expectPlayingFrom(page, paths[2], 0);
});

test('a second tab leaves the music to the first one', async ({ page, context }) => {
    await interrupt(page, {});
    await expectPlayingFrom(page, paths[1], 100);
    const other = await context.newPage();
    await serveSongs(other);
    await other.goto('/');
    await expect(other.getByTestId('player')).toBeVisible();
    await other.waitForTimeout(1500);
    expect((await getAudio(other)).paused).toBe(true);
    expect((await getAudio(page)).paused).toBe(false);
});

test('music continues when the server comes back', async ({ page }) => {
    isServerDown = true;
    await interrupt(page, {});
    await expect(page.getByTestId('playback-notice')).toContainText('Connection lost');
    await expect(page.getByTestId('playback-error')).toBeHidden();
    isServerDown = false;
    await expectPlayingFrom(page, paths[1], 100);
    await expect(page.getByTestId('playback-notice')).toBeHidden();
});

test('pausing also stops waiting for the server', async ({ page }) => {
    isServerDown = true;
    await interrupt(page, {});
    await expect(page.getByTestId('playback-notice')).toContainText('Connection lost');
    await page.getByTestId('toggle-playback').click();
    await expect(page.getByTestId('playback-notice')).toBeHidden();
    isServerDown = false;
    await page.waitForTimeout(3000);
    expect((await getAudio(page)).paused).toBe(true);
    await page.getByTestId('toggle-playback').click();
    await expectPlayingFrom(page, paths[1], 100);
});

test('music that freezes starts again', async ({ page }) => {
    await interrupt(page, {});
    await expectPlayingFrom(page, paths[1], 100);
    await page.evaluate(() => { document.querySelector('audio')!.playbackRate = 0; });
    const { seconds } = await getAudio(page);
    await expect.poll(async () => (await getAudio(page)).seconds, { timeout: 10000 }).toBeGreaterThan(seconds + 0.5);
});

test.describe('when the browser blocks sound', () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => {
            let wasClicked = false;
            window.addEventListener('pointerdown', () => { wasClicked = true; }, true);
            const play = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function () {
                return wasClicked ? play.call(this) : Promise.reject(new DOMException('', 'NotAllowedError'));
            };
        });
    });

    test('one click continues the song', async ({ page }) => {
        await interrupt(page, {});
        await expect(page.getByTestId('continue-playback')).toHaveText(/Continue at 1:40/);
        await page.getByTestId('continue-playback').click();
        await expectPlayingFrom(page, paths[1], 100);
        await expect(page.getByTestId('playback-notice')).toBeHidden();
    });

    test('the offer can be dismissed', async ({ page }) => {
        await interrupt(page, {});
        await page.getByTestId('dismiss-continue').click();
        await expect(page.getByTestId('playback-notice')).toBeHidden();
        await page.reload();
        await page.waitForTimeout(1000);
        await expect(page.getByTestId('playback-notice')).toBeHidden();
    });
});
