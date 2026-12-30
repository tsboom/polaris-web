import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('album').filter({ hasText: 'Picnic', hasNotText: 'Remixes' }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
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

test("shows only the artist, title, file type and duration of each song", async ({ page }) => {
    const song = page.getByTestId('playlist-song').filter({ hasText: 'Blueberry' });
    await expect(song.getByTestId('album-art')).toBeVisible();
    await expect(song.getByTestId('song')).toHaveText(/^\s*Tobokegao\s*ブルーベリーパイ \(Blueberry Pie\)\s*MP3\s*\d+:\d\d\s*$/);
    await expect(song).not.toContainText('Picnic');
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
    const getPageWidth = async () => (await page.getByRole('main').boundingBox())!.width;
    const width = await getPageWidth();
    await page.getByTestId('toggle-playlist').click();
    await expect(page.getByTestId('clear-playlist')).toBeHidden();
    // The rest of the page uses the space
    await expect.poll(getPageWidth).toBeGreaterThan(width * 1.5);
    await page.reload();
    await expect(page.getByTestId('toggle-playlist')).toBeVisible();
    await expect(page.getByTestId('clear-playlist')).toBeHidden();
    await page.getByTestId('toggle-playlist').click();
    await expect(page.getByTestId('clear-playlist')).toBeVisible();
    await expect(page.getByTestId('playlist-song')).toHaveCount(7);
    await expect.poll(getPageWidth).toBe(width);
});

// A short, silent MP3 file with a comment and a tempo
function makeAudioWithTags(comment: string, bpm: string): Buffer {
    const makeFrame = (id: string, content: string) =>
        Buffer.concat([Buffer.from(id), Buffer.from([0, 0, 0, content.length, 0, 0]), Buffer.from(content, "latin1")]);
    const frame = Buffer.concat([makeFrame("COMM", "\0eng\0" + comment), makeFrame("TBPM", "\0" + bpm)]);
    const header = Buffer.concat([Buffer.from("ID3"), Buffer.from([3, 0, 0, 0, 0, 0, frame.length])]);
    const silence = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0]), Buffer.alloc(413)]);
    return Buffer.concat([header, frame, ...Array(200).fill(silence)]);
}

test("the player shows the file extension, tempo and comment", async ({ page }) => {
    const audio = makeAudioWithTags("Recorded on a rainy night", "121.96");
    // Otherwise the server reads the original files
    await page.route("**/api/song_tags", route => route.fulfill({ status: 404 }));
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
    await page.getByTestId('clear-playlist').click();
    await page.getByTestId('queue-all').click();
    const player = page.getByTestId('player');
    await expect(player.getByTestId('player-file-extension')).toHaveText('MP3');
    await expect(player.getByTestId('player-bpm')).toContainText('122 BPM');
    await expect(page.getByTestId('playlist-song').getByTestId('song-comment')).toHaveCount(5);
    await player.getByTestId('song-comment').hover();
    await expect(page.getByTestId('comment-popup')).toHaveText("Recorded on a rainy night");

    // Right after the title of each song on the album
    const row = page.getByTestId('album-song-file-type').first().locator('..');
    const [title, note] = [row.getByText('Above The Water'), row.getByTestId('song-comment')];
    const [titleBox, noteBox] = [await title.boundingBox(), await note.boundingBox()];
    expect(noteBox!.x + noteBox!.width - titleBox!.x - titleBox!.width).toBeLessThan(8);

    // Also in the list of all songs by an artist
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).and(page.locator(':not([data-pw="playlist-panel"] *, [data-pw="player"] *)')).click();
    await page.getByTestId('artist-display-mode').getByRole('button', { name: 'List' }).click();
    await expect(page.getByTestId('artist-song').first().getByTestId('song-bpm')).toHaveText('122');
});
