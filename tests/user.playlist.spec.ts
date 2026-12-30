import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('album').filter({ hasText: 'Picnic', hasNotText: 'Remixes' }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('play-all').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(7);
});

test("Can clear playlist", async ({ page }) => {
    await page.getByTestId('clear-playlist').click();
    await expect(page.getByTestId('playlist-song')).toHaveCount(0);
});

test("Can remove playlist songs", async ({ page }) => {
    await page.getByTestId('playlist-song').getByText('Blueberry').click();
    await page.getByTestId('playlist-song').getByText('Sherbet').click({ modifiers: ["Shift"] });
    await page.getByTestId('playlist-song').getByText('Sherbet').press('Delete');
    await expect(page.getByTestId('playlist-song')).toHaveCount(4);
});

test("Can jump to a track", async ({ page }) => {
    await page.getByTestId('playlist-song').getByText('Why').click({ clickCount: 2 });
    await expect(page.getByTestId('player')).toContainText('Why');
});

test("Can open playlist stats", async ({ page }) => {
    await page.getByTestId('show-playlist-stats').click();
    await expect(page.getByTestId('song-count')).toHaveText('7');
});

test("Can collapse and expand playlist panel", async ({ page }) => {
    await page.getByTestId('toggle-playlist').click();
    await expect(page.getByTestId('clear-playlist')).toBeHidden();
    await page.reload();
    await expect(page.getByTestId('toggle-playlist')).toBeVisible();
    await expect(page.getByTestId('clear-playlist')).toBeHidden();
    await page.getByTestId('toggle-playlist').click();
    await expect(page.getByTestId('clear-playlist')).toBeVisible();
    await expect(page.getByTestId('playlist-song')).toHaveCount(7);
});

// A short, silent MP3 file with a comment
function makeAudioWithComment(comment: string): Buffer {
    const content = Buffer.concat([Buffer.from("\0eng\0", "latin1"), Buffer.from(comment, "latin1")]);
    const frame = Buffer.concat([Buffer.from("COMM"), Buffer.from([0, 0, 0, content.length, 0, 0]), content]);
    const header = Buffer.concat([Buffer.from("ID3"), Buffer.from([3, 0, 0, 0, 0, 0, frame.length])]);
    const silence = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0]), Buffer.alloc(413)]);
    return Buffer.concat([header, frame, ...Array(200).fill(silence)]);
}

test("the player shows the file extension and the comment", async ({ page }) => {
    const audio = makeAudioWithComment("Recorded on a rainy night");
    await page.route(/\/api\/audio\//, route => {
        const [, first, last] = /bytes=(\d+)-(\d*)/.exec(route.request().headers()["range"] || "bytes=0-")!;
        const start = Number(first);
        const end = Math.min(last ? Number(last) : Infinity, audio.length - 1);
        return route.fulfill({
            status: 206,
            body: audio.subarray(start, end + 1),
            headers: { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${audio.length}` },
        });
    });
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('play-all').click();
    const player = page.getByTestId('player');
    await expect(player.getByTestId('player-file-extension')).toHaveText('.mp3');
    await player.getByTestId('song-comment').hover();
    await expect(page.getByTestId('comment-popup')).toHaveText("Recorded on a rainy night");
});
