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

// A silent WAV file with a comment
function makeAudioWithComment(comment: string): Buffer {
    const chunk = (id: string, data: Buffer) => {
        const size = Buffer.alloc(4);
        size.writeUInt32LE(data.length);
        return Buffer.concat([Buffer.from(id), size, data, Buffer.alloc(data.length % 2)]);
    };
    const format = Buffer.from([1, 0, 1, 0, 0x40, 0x1f, 0, 0, 0x40, 0x1f, 0, 0, 1, 0, 8, 0]);
    return chunk("RIFF", Buffer.concat([
        Buffer.from("WAVE"),
        chunk("fmt ", format),
        chunk("LIST", Buffer.concat([Buffer.from("INFO"), chunk("ICMT", Buffer.from(`${comment}\0`))])),
        chunk("data", Buffer.alloc(80000, 128)),
    ]));
}

test("the player shows the file extension and the comment", async ({ page }) => {
    const audio = makeAudioWithComment("Recorded on a rainy night");
    await page.route(/\/api\/audio\//, route => route.fulfill({ body: audio, contentType: "audio/wav" }));
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
    await page.getByTestId('play-all').click();
    const player = page.getByTestId('player');
    await expect(player.getByTestId('player-file-extension')).toHaveText('.mp3');
    await player.getByTestId('song-comment').hover();
    await expect(page.getByTestId('comment-popup')).toHaveText("Recorded on a rainy night");
});
