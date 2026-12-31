import { test, expect } from '@playwright/test';

test("keys open pages, but not while typing", async ({ page }) => {
    await page.goto("/#/albums");
    await expect(page.getByTestId('status-bar')).toBeVisible();
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/#\/files$/);

    await page.locator('#filter').click();
    await page.keyboard.type('m3');
    await expect(page.locator('#filter')).toHaveValue('m3');
    await expect(page).toHaveURL(/#\/files$/);

    await page.keyboard.press('Escape');
    await page.keyboard.press('3');
    await expect(page).toHaveURL(/#\/artists$/);
});

test("single-key shortcuts can be turned off", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await page.getByTestId('single-key-shortcuts').getByRole('switch').click();
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/#\/settings\/preferences$/);
    await page.getByTestId('single-key-shortcuts').getByRole('switch').click();
    await page.keyboard.press('2');
    await expect(page).toHaveURL(/#\/files$/);
});

test("lists the shortcuts", async ({ page }) => {
    await page.goto("/#/albums");
    await expect(page.getByTestId('status-bar')).toBeVisible();
    await page.keyboard.press('?');
    await expect(page.getByTestId('shortcut-help')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('shortcut-help')).toBeHidden();
});

test("art can be hidden", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await expect(page.locator('.art').first()).toBeVisible();
    await page.getByTestId('show-art').getByRole('switch').click();
    await expect(page.locator('.art')).toHaveCount(0);
});

test("the page and the playlist can be reached with the keyboard", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await expect(page.getByTestId('sidebar')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
    await expect(page.getByTestId('playlist-songs').getByRole('listbox')).toHaveAttribute('tabindex', '0');
});

test("a theme that no longer exists is replaced", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    await page.evaluate(() => {
        const { name } = JSON.parse(localStorage.getItem('current_user')!);
        localStorage.setItem(`${name}.theme`, 'gone');
    });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-polaris-style', 'terminal');
    await expect(page.getByTestId('ghost')).toBeVisible();
});

test("choices in a dropdown are readable, also under the mouse", async ({ page }) => {
    await page.goto("/#/albums");
    await page.getByTestId('playlist-panel').locator('[aria-haspopup=listbox]').click();
    const options = page.getByTestId('playlist-panel').locator('[role=listbox] > [role=option]');
    for (let i = 0; i < await options.count(); i++) {
        await options.nth(i).hover();
        const contrasts = await options.evaluateAll(elements => {
            const luminance = (color: string) => {
                const [r, g, b] = color.match(/[\d.]+/g)!.map(Number)
                    .map(v => v / 255)
                    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const isTransparent = (color: string) => color == "transparent" || /, 0\)$/.test(color);
            return elements.map(element => {
                const background = [element, element.parentElement!]
                    .map(e => getComputedStyle(e).backgroundColor).find(c => !isTransparent(c))!;
                const [dark, light] = [getComputedStyle(element.querySelector("span")!).color, background]
                    .map(luminance).sort((a, b) => a - b);
                return (light + 0.05) / (dark + 0.05);
            });
        });
        expect(Math.min(...contrasts)).toBeGreaterThan(4.5);
    }
});

test("missing covers have a ghost that fits, or an icon in other themes", async ({ page }) => {
    await page.route(/\/api\/thumbnail\//, route => route.fulfill({ status: 404 }));
    await page.goto("/");
    await page.getByTestId('sidebar').getByTestId('albums').click();
    const ghost = page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('missing-image').locator('pre:visible');
    await expect(ghost).toHaveCount(1);
    const [inner, outer] = [await ghost.boundingBox(), await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('missing-image').boundingBox()];
    expect(inner!.width).toBeLessThan(outer!.width);
    expect(inner!.width).toBeGreaterThan(outer!.width / 2);
    expect(inner!.height).toBeLessThan(outer!.height);

    // The covers in the playlist are too small for a ghost
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    const small = page.getByTestId('playlist-song').first().getByTestId('missing-image');
    await expect(small).toBeVisible();
    await expect(small.locator('pre')).toBeHidden();
    await page.getByTestId('sidebar').getByTestId('albums').click();

    await page.evaluate(() => localStorage.setItem('testUser.theme', 'dark'));
    await page.reload();
    await expect(page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('missing-image')).toBeVisible();
    await expect(page.locator('.art-ghost')).toHaveCount(0);
});

test("the number of each page is to the right of its name", async ({ page }) => {
    await page.goto("/");
    const item = page.getByTestId('sidebar').getByTestId('files');
    const [number, name] = [await item.locator('kbd').boundingBox(), await item.getByText('Files').boundingBox()];
    expect(name!.x + name!.width).toBeLessThan(number!.x);
});

test("the menu has icons", async ({ page }) => {
    for (const [menu, viewport] of [["sidebar", { width: 1280, height: 800 }], ["mobile-navigation", { width: 390, height: 844 }], ["mobile-navigation", { width: 844, height: 390 }]] as const) {
        await page.setViewportSize(viewport);
        await page.goto("/#/albums");
        for (const id of ['search', 'files', 'artists', 'albums', 'mixes', 'playlists', 'genres', 'settings']) {
            const icon = page.getByTestId(menu).getByTestId(id).locator('.material-icons-round');
            await expect(icon).toBeVisible();
            await expect(icon).toHaveCSS('font-family', /Material Icons/);
            // The name of the icon would be wider
            await expect.poll(async () => (await icon.boundingBox())!.width).toBeLessThan(40);
        }
    }
});

test("the player has a title bar that moves with the music and shows loading", async ({ page }) => {
    let isSlow = true;
    await page.route(/api\/audio\/(?!.*original)/, async route => {
        while (isSlow) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        await route.continue().catch(() => { });
    });
    await page.goto("/#/albums");
    const titleBar = page.getByTestId('title-bar');
    await expect(titleBar).toContainText('Now playing');
    await expect(titleBar).not.toHaveClass(/is-moving/);

    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(titleBar).toContainText('Loading');
    isSlow = false;
    await expect(titleBar).toHaveClass(/is-moving/);
    await expect(titleBar.getByTestId('title-bar-state')).toHaveText('play_arrow');
    await expect(titleBar).toContainText('Now playing');

    await page.getByTestId('toggle-playback').click();
    await expect(titleBar).not.toHaveClass(/is-moving/);
    await expect(titleBar.getByTestId('title-bar-state')).toHaveText('pause');
    // Also readable while nothing moves
    const [ink, paper] = await titleBar.evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]
        .map(color => color.match(/[\d.]+/g)!.slice(0, 3).reduce((sum, value) => sum + +value, 0) / 3));
    expect(Math.abs(ink - paper)).toBeGreaterThan(120);
});

test("the whole album page scrolls to the end of the cover and the songs", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await page.goto("/#/albums");
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    const albumPage = page.getByTestId('album-page');
    const songs = albumPage.getByRole('listbox', { name: "Songs" });
    await songs.getByRole('option').first().hover();
    const coverTop = (await page.getByTestId('album-cover').boundingBox())!.y;
    await page.mouse.wheel(0, 100);
    await expect.poll(async () => (await page.getByTestId('album-cover').boundingBox())!.y).toBeLessThan(coverTop);
    await page.mouse.wheel(0, 5000);
    await expect.poll(() => albumPage.evaluate(e => Math.abs(e.scrollHeight - e.clientHeight - e.scrollTop))).toBeLessThan(2);
    const bottoms = await albumPage.evaluate(e => [e, e.querySelector('[data-pw=album-cover] > :last-child')!, [...e.querySelectorAll('[role=option]')].pop()!]
        .map(element => element.getBoundingClientRect().bottom));
    expect(bottoms[1]).toBeLessThanOrEqual(bottoms[0] + 1);
    expect(bottoms[2]).toBeLessThanOrEqual(bottoms[0] + 1);

    // The keyboard brings songs back into view
    await songs.focus();
    await page.keyboard.press('Home');
    for (let i = 0; i < 8; i++) {
        await page.keyboard.press('ArrowUp');
    }
    await expect(songs.getByRole('option').first()).toBeInViewport({ ratio: 1 });
});

test("shows who is online and what they are playing", async ({ page }) => {
    const reports: { client_id: string, song?: string }[] = [];
    await page.route("**/api/listening", async route => {
        const report = route.request().postDataJSON();
        reports.push(report);
        await route.fulfill({ json: [{ username: "someone", song: "Somewhere/Some Song.mp3" }, { username: "me", song: report.song }] });
    });
    // Songs are only reported after a second, which is longer than some of the test songs last
    await page.route("**/api/audio/**", route => route.fulfill({ contentType: "audio/wav", body: makeSilence(60) }));
    await page.goto("/#/albums");
    const listeners = page.getByTestId('listeners');
    await expect(listeners).toContainText(/1 listening.*2 online/);

    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(listeners).toContainText(/2 listening.*2 online/);
    expect(reports[reports.length - 1].song).toBeTruthy();
    expect(new Set(reports.map(r => r.client_id)).size).toBe(1);

    await listeners.hover();
    const popup = page.getByTestId('listeners-popup');
    await expect(popup.getByTestId('listener')).toHaveCount(2);
    await page.mouse.move(400, 300);
    await expect(popup).toBeHidden();

    await listeners.getByRole('button').press('Enter');
    await expect(popup).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();

    await listeners.hover();
    await popup.getByRole('link', { name: "Some Song.mp3" }).click();
    await expect(page).toHaveURL(/#\/songs\/Somewhere/);
    await expect(popup).toBeHidden();
});

test("hides who is online when the server doesn't know", async ({ page }) => {
    let numRequests = 0;
    await page.route("**/api/listening", route => { numRequests++; return route.fulfill({ status: 404 }); });
    await page.goto("/#/albums");
    await expect(page.getByTestId('status-bar')).toBeVisible();
    await expect.poll(() => numRequests).toBe(1);
    await expect(page.getByTestId('listeners')).toHaveCount(0);
});

test("the played part of the waveform has moving colors", async ({ page }) => {
    await page.goto("/#/albums");
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    const colors = page.getByTestId('waveform-colors');
    const getPlayState = () => colors.locator('.term-colors').evaluate(e => getComputedStyle(e).animationPlayState);
    await expect(colors).toBeAttached();
    await expect.poll(getPlayState).toBe('running');
    await page.getByTestId('toggle-playback').click();
    await expect.poll(getPlayState).toBe('paused');
});

test("selecting a part of the waveform plays it, and shows loading until it is there", async ({ page }) => {
    const audio = makeSilence(60);
    // The second half doesn't arrive until it is needed
    let isSlow = true;
    await page.route("**/api/audio/**", async route => {
        // In pieces, like songs that are too large to download at once
        const start = Number(/bytes=(\d+)-/.exec(route.request().headers()["range"] || "bytes=0-")![1]);
        const end = Math.min(start + 80000, audio.length) - 1;
        while (isSlow && start > audio.length / 2) {
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        await route.fulfill({
            status: 206,
            body: audio.subarray(start, end + 1),
            headers: { "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${audio.length}` },
        }).catch(() => {});
    });
    await page.goto("/#/albums");
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    const titleBar = page.getByTestId('title-bar');
    await expect(titleBar).toHaveClass(/is-moving/);

    const waveform = page.getByRole('slider', { name: 'Position in the song' });
    const time = () => page.evaluate(() => document.querySelector('audio')!.currentTime);
    const selectAt = async (fraction: number) => {
        const { width, height } = (await waveform.boundingBox())!;
        await waveform.click({ position: { x: width * fraction, y: height / 2 } });
    };
    await selectAt(0.75);
    await expect(titleBar).toContainText('Loading');
    expect(await time()).toBeCloseTo(45, 0);
    isSlow = false;
    await expect(titleBar).toHaveClass(/is-moving/);
    await expect.poll(time).toBeGreaterThan(45.2);
    expect(await time()).toBeLessThan(52);

    // Also when the song was paused
    await page.getByTestId('toggle-playback').click();
    await expect(titleBar).not.toHaveClass(/is-moving/);
    await selectAt(0.25);
    await expect(titleBar).toHaveClass(/is-moving/);
    expect(await time()).toBeGreaterThan(14);
    expect(await time()).toBeLessThan(20);
});

test("the player on small screens has centered buttons, a small volume button and a ghost", async ({ page }) => {
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
        await page.setViewportSize(viewport);
        await page.goto("/#/now-playing");
        const box = (await page.getByTestId('toggle-playback').boundingBox())!;
        expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
        const next = (await page.getByTestId('next').boundingBox())!;
        const button = page.getByTestId('volume-button');
        expect(next.x + next.width).toBeLessThan((await button.boundingBox())!.x);

        const slider = page.getByTestId('player').getByRole('slider', { name: 'Volume' });
        await expect(slider).toHaveCount(0);

        // Pressing it mutes, holding it opens an upright slider that the same finger can move
        await button.click();
        await expect(button).toHaveAccessibleName('Unmute');
        await button.click();
        await expect(button).toHaveAccessibleName('Mute');
        await expect(slider).toHaveCount(0);
        const at = (await button.boundingBox())!;
        await page.mouse.move(at.x + 20, at.y + 20);
        await page.mouse.down();
        await expect(slider).toBeInViewport({ ratio: 1 });
        const track = (await slider.boundingBox())!;
        expect(track.height).toBeGreaterThan(track.width * 5);
        const getVolume = async () => Number(await slider.getAttribute('aria-valuenow'));
        const before = await getVolume();
        await page.mouse.move(at.x + 20, at.y + 20 + track.height / 4);
        await expect.poll(getVolume).toBeCloseTo(before - 0.25, 1);
        await page.mouse.up();
        await expect(button).toHaveAccessibleName('Mute');
        await slider.click({ position: { x: 2, y: track.height * 0.2 } });
        await expect.poll(getVolume).toBeCloseTo(0.8, 1);
        await page.getByTestId('title-bar').click({ position: { x: viewport.width / 2, y: 20 } });
        await expect(slider).toHaveCount(0);
        await expect(page.getByTestId('mobile-ghost').locator('pre')).toBeInViewport({ ratio: 1 });
    }
});

test("the playlist icon in the title bar shows and hides the playlist", async ({ page }) => {
    await page.goto("/#/files");
    const button = page.getByTestId('title-bar').getByRole('button', { name: "Show or hide playlist" });
    const heading = page.getByRole('heading', { name: "New Playlist" });
    await expect(heading).toBeVisible();
    await button.click();
    await expect(heading).toBeHidden();
    await button.click();
    await expect(heading).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('title-bar').getByRole('button', { name: "Show playlist" }).click();
    await expect(page).toHaveURL(/#\/queue$/);
});

test("the file browser has icons for folders", async ({ page }) => {
    await page.goto("/#/files");
    const icon = page.getByTestId('node').first().locator('.material-icons-round').last();
    await expect(icon).toHaveText('folder');
    await expect(icon).toHaveClass(/is-real/);
});

test("every album is listed, and LPs are the long ones", async ({ page }) => {
    const makeSongs = (album: string, titles: string[], duration: number) => titles.map((title, i) =>
        ({ path: `${album}/${i}.mp3`, title, album, artists: ['Someone'], duration }));
    const songs = [
        ...makeSongs('Long', ['A', 'B', 'C', 'D', 'E'], 361),
        ...makeSongs('Exactly 30 Minutes', ['A', 'B', 'C', 'D', 'E'], 360),
        ...makeSongs('Four Songs', ['A', 'B', 'C', 'D'], 900),
        ...makeSongs('Repeated Titles', ['A', 'B', 'C', 'D', 'a', 'B '], 900),
        ...makeSongs('Remixes', ['One', 'One (Someone Remix)', 'One [Dub]', 'Two', 'Two - Radio Edit', 'Two Club Mix', 'Three feat. Someone', 'Three'], 900),
        ...makeSongs('Long With Remixes', ['One', 'One (Someone Remix)', 'Two', 'Three', 'Four - Part Of It', 'Four'], 400),
        ...makeSongs('Single', ['A'], 200),
    ];
    const names = [...new Set(songs.map(song => song.album))];
    const albums = names.map(name => ({ name, main_artists: ['Someone'] }));
    await page.route(/\/api\/flatten/, route => route.fulfill({ json: { paths: songs.map(s => s.path), first_songs: songs } }));
    await page.route(/\/api\/albums$/, route => route.fulfill({ json: albums }));
    // Older servers leave this to the page
    await page.route("**/api/albums/long", route => route.fulfill({ status: 404 }));
    await page.route(/\/api\/albums\/(recent|random)/, route => {
        const offset = +new URL(route.request().url()).searchParams.get('offset')!;
        return route.fulfill({ json: albums.slice(offset) });
    });

    await page.goto("/#/albums");
    const listed = page.getByTestId('album');
    await expect(listed).toHaveCount(names.length);
    await page.getByRole('button', { name: 'LPs' }).click();
    await expect(listed).toHaveText([/Long\s*Someone/, /Long With Remixes/]);
    for (const name of ['Random', 'All', 'Recently Added']) {
        await page.getByRole('button', { name, exact: true }).click();
        await expect(listed).toHaveCount(names.length);
    }
});

test("LPs come from the server, without asking for every song", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    await page.route("**/api/albums/long", route => route.fulfill({ json: [{ name: "Long", main_artists: ["Someone"] }] }));
    await page.goto("/#/albums");
    await page.getByRole('button', { name: 'LPs' }).click();
    await expect(page.getByTestId('album')).toHaveText([/Long\s*Someone/]);
    expect(requests).toContain("/api/albums/long");
    expect(requests.filter(path => path == "/api/albums" || path.startsWith("/api/flatten"))).toEqual([]);
});

test("albums and genres have no button that replaces the playlist", async ({ page }) => {
    await page.goto("/#/albums");
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    const album = page.getByTestId('queue-all');
    await album.click();
    const songs = page.getByTestId('playlist-song');
    const count = async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('testUser.playlist') || "[]"))).length;
    await expect.poll(count).toBeGreaterThan(0);
    const once = await count();
    await expect(songs.first()).toBeVisible();
    await album.click();
    await expect.poll(count).toBe(2 * once);
    await expect(page.getByRole('button', { name: "Play All" })).toHaveCount(0);
    await page.route(/\/api\/genre\//, route => route.fulfill({ json: { name: "Some", related_genres: {}, main_artists: [], recently_added: [] } }));
    await page.goto("/#/genres/Some");
    await expect(page.getByRole('button', { name: "Queue All" })).toBeVisible();
    await expect(page.getByRole('button', { name: "Play All" })).toHaveCount(0);
});

for (const [device, viewport] of [["computers", { width: 1280, height: 800 }], ["phones", { width: 390, height: 844 }]] as const) {
    test(`saved playlists can be edited on ${device}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const name = `Edited ${Math.random()}`;
        const isPhone = viewport.width < 960;
        const songs = () => page.evaluate(() => JSON.parse(localStorage.getItem('testUser.playlist') || "[]").length);
        const fill = async () => {
            await page.goto("/#/albums");
            await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
            const before = await songs();
            await page.getByTestId('queue-all').click();
            await expect.poll(songs).toBeGreaterThan(before);
        };
        const openQueue = () => isPhone ? page.goto("/#/queue") : Promise.resolve();

        await fill();
        const saved = await songs();
        await openQueue();
        await page.getByTestId('save-playlist').click();
        await page.getByLabel('playlist name').fill(name);
        await page.getByTestId('submit-save-playlist').click();
        await page.goto("/#/playlists");
        const row = page.getByTestId('saved-playlist').filter({ hasText: name });
        const lock = row.getByRole('img', { name: 'Private' });
        await expect(lock).toBeVisible();
        expect(await lock.evaluate(e => getComputedStyle(e).fontFamily)).toContain('Material Icons');

        // Nothing is lost, so there is no question
        await openQueue();
        await page.getByTestId('clear-playlist').click();
        if (!isPhone) {
            await page.getByTestId('toggle-playlist').click();
        }
        await page.goto("/#/playlists");
        await row.getByTestId('edit-playlist').click();
        await expect.poll(songs).toBe(saved);
        await expect(page.getByTestId('edit-playlist-dialog')).toHaveCount(0);
        await expect(page.getByTestId('playlist-songs')).toBeVisible();
        await expect(page.getByRole('heading', { name })).toBeVisible();

        // Unsaved songs are only replaced after a yes
        await page.getByTestId('clear-playlist').click();
        await fill();
        await fill();
        const unsaved = await songs();
        await page.goto(`/#/playlists`);
        await row.getByText(name).click();
        await page.getByTestId('edit-playlist').click();
        const dialog = page.getByTestId('edit-playlist-dialog');
        await expect(dialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0);
        expect(await songs()).toBe(unsaved);
        await page.getByTestId('edit-playlist').click();
        await page.getByTestId('confirm-edit-playlist').click();
        await expect.poll(songs).toBe(saved);

        // They can also be saved first, but not over another playlist
        await openQueue();
        await page.getByTestId('clear-playlist').click();
        await fill();
        await fill();
        await page.goto("/#/playlists");
        await row.getByTestId('edit-playlist').click();
        const save = page.getByTestId('save-before-edit');
        await expect(save).toBeDisabled();
        await page.getByLabel('playlist name').fill(name);
        await expect(dialog).toContainText("already have a playlist");
        await expect(save).toBeDisabled();
        const other = `Kept ${Math.random()}`;
        await page.getByLabel('playlist name').fill(other);
        await page.route("**/api/playlist/*", route => route.request().method() == "PUT" ? route.fulfill({ status: 500 }) : route.fallback());
        await save.click();
        await expect(dialog).toHaveCount(0);
        expect(await songs()).toBe(unsaved);
        await page.unroute("**/api/playlist/*");
        await row.getByTestId('edit-playlist').click();
        await page.getByLabel('playlist name').fill(other);
        await save.click();
        await expect.poll(songs).toBe(saved);
        await page.goto("/#/playlists");
        const kept = page.getByTestId('saved-playlist').filter({ hasText: other });
        await expect(kept.getByRole('img', { name: 'Private' })).toBeVisible();
        await expect(kept.getByTestId('edit-playlist')).toBeVisible();

        // Changes to a saved playlist go to that playlist
        await fill();
        const changed = await songs();
        expect(changed).toBeGreaterThan(saved);
        await page.goto("/#/playlists");
        await kept.getByTestId('edit-playlist').click();
        await expect(page.getByLabel('playlist name')).toHaveValue(name);
        await expect(dialog).toContainText("Updates your saved playlist");
        await save.click();
        await expect(dialog).toHaveCount(0);
        await expect.poll(songs).toBe(unsaved);
        await page.goto("/#/playlists");
        await row.getByText(name).click();
        await expect(page.getByTestId('playlist-info')).toContainText(`${changed} songs`);
        await page.goto("/#/playlists");
        await kept.getByText(other).click();
        await expect(page.getByTestId('playlist-info')).toContainText(`${unsaved} songs`);
        await page.getByTestId('delete-playlist').click();
        await expect(page).toHaveURL(/#\/playlists$/);

        await page.goto("/#/playlists");
        await row.getByText(name).click();
        await page.getByTestId('delete-playlist').click();
        await expect(page).toHaveURL(/#\/playlists$/);
        await expect(page.getByTestId('saved-playlist').filter({ hasText: name })).toHaveCount(0);
    });
}

test("users fit on one line each, and their password can be changed", async ({ page }) => {
    const changes: string[] = [];
    await page.route("**/api/users", route => route.fulfill({ json: ["testUser", "Robin", "Sam"].map(name => ({ name, is_admin: name == "testUser" })) }));
    await page.route("**/api/user/*", route => {
        changes.push(`${route.request().method()} ${route.request().url().split("/").pop()} ${route.request().postData() ?? ""}`);
        return route.fulfill({ status: 200 });
    });
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await page.goto("/#/settings/users");
        const users = page.getByTestId('user');
        await expect(users).toHaveCount(3);
        for (const user of await users.all()) {
            expect((await user.boundingBox())!.height).toBeLessThan(64);
        }
        await expect(users.first().getByTestId('delete-user')).toBeDisabled();
        await users.last().getByTestId('change-password').click();
        const password = page.getByLabel('New Password');
        await expect(password).toBeInViewport({ ratio: 1 });
        expect((await password.boundingBox())!.width).toBeGreaterThan(130);
        await password.fill('secret');
        await page.getByRole('button', { name: 'Apply' }).click();
        await expect(password).toHaveCount(0);
        await users.nth(1).getByRole('switch').click();
    }
    await expect.poll(() => changes.length).toBe(4);
    expect(changes[0]).toMatch(/^PUT Sam .*secret/);
    expect(changes[1]).toMatch(/^PUT Robin .*new_is_admin":true/);
});

test("shuffle and the ways to display lists are icons with a name", async ({ page }) => {
    await page.goto("/#/albums");
    for (const name of ["Shuffle", "Compact", "List", "Grid"]) {
        const buttons = page.getByRole('button', { name, exact: true });
        await expect(buttons.first()).toBeVisible();
        for (const button of await buttons.all()) {
            await expect(button).toHaveAttribute('title', name);
            expect(await button.locator('.material-icons-round').evaluate(e => getComputedStyle(e).fontFamily)).toContain('Material Icons');
        }
    }
    const compact = page.getByRole('button', { name: "Compact", exact: true });
    await compact.click();
    await expect(compact).toHaveAttribute('aria-pressed', 'true');
});

test("the letters next to a list keep their color after they were selected", async ({ page }) => {
    await page.route("**/api/artists", async route => {
        const [artist] = await (await route.fetch()).json();
        await route.fulfill({ json: [..."ABCDEFGHIKLMNOPRST"].flatMap(l => [1, 2, 3, 4].map(n => ({ ...artist, name: `${l}rtist ${n}` }))) });
    });
    await page.goto("/#/artists");
    const letters = page.getByTestId('letter-index');
    const letter = letters.locator(':scope > div', { hasText: /^M$/ }).first(); // The bubble comes after the letters
    const color = () => letter.evaluate(e => getComputedStyle(e).color);
    await expect(letter).toBeVisible();
    const before = await color();
    await letter.hover();
    await page.mouse.down();
    await expect(page.getByTestId('letter-bubble')).toHaveText('M');
    expect(await color()).toBe(before);
    await page.mouse.up();
    await expect(page.getByTestId('letter-bubble')).toHaveCount(0);
    expect(await color()).toBe(before);
    await expect(page.getByRole('main').getByText('Mrtist 1')).toBeInViewport();
});

test("rows of the file browser alternate, also in folders", async ({ page }) => {
    await page.route(/\/api\/browse/, route => {
        const isRoot = /browse\/?$/.test(new URL(route.request().url()).pathname);
        return route.fulfill({ json: isRoot ? [{ path: "A", is_directory: true }, { path: "B", is_directory: true }] : [1, 2, 3].map(i => ({ path: `A/${i}.mp3`, is_directory: false })) });
    });
    await page.goto("/#/files");
    const rows = page.getByTestId('node');
    await expect(rows).toHaveCount(2);
    await rows.first().getByTestId('toggle').click();
    await expect(rows).toHaveCount(5);
    await page.mouse.move(0, 0);
    const looks = await rows.evaluateAll(rows => rows.map(row => {
        const { left, right } = row.getBoundingClientRect();
        return { left, right, color: getComputedStyle(row).backgroundColor };
    }));
    expect(new Set(looks.map(l => `${l.left} ${l.right}`)).size).toBe(1);
    expect(looks[1].color).not.toBe(looks[2].color);
    expect(looks[3].color).toBe(looks[1].color);
    expect(looks[4].color).toBe(looks[2].color);
});

test("small screens show who is online at the top of each page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/api/listening", route => route.fulfill({ json: [{ username: "someone", song: "Somewhere/Some Song.mp3" }, { username: "me" }] }));
    const listeners = page.getByTestId('listeners');
    const popup = page.getByTestId('listeners-popup');
    for (const name of ["search", "files", "artists", "albums", "playlists", "genres", "settings"]) {
        await page.goto(`/#/${name}`);
        await expect(listeners).toHaveCount(1);
        await expect(listeners).toContainText(/1 listening.*2 online/);
        await listeners.getByRole('button', { name: /1 listening.*2 online/ }).click();
        await expect(popup.getByTestId('listener')).toHaveCount(2);
        // Not covered by anything else on the page
        await popup.getByRole('link', { name: "Some Song.mp3" }).click({ trial: true });
        await page.keyboard.press('Escape');
        await expect(popup).toBeHidden();
    }
    await listeners.getByRole('button').click();
    await popup.getByRole('link', { name: "Some Song.mp3" }).click();
    await expect(page).toHaveURL(/#\/songs\/Somewhere/);
});

test("small screens open the playlist from every page and from the player", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const button = page.getByTestId('corner-playlist');
    for (const name of ["search", "files", "artists", "albums", "playlists", "genres", "settings/preferences"]) {
        await page.goto(`/#/${name}`);
        await button.click();
        await expect(page).toHaveURL(/#\/queue$/);
        await expect(page.getByRole('heading', { name: "New Playlist" })).toBeVisible();
        await button.click();
        await expect(page).toHaveURL(new RegExp(`#/${name}$`));
    }

    await page.getByTestId('open-player').click();
    const titleBar = page.getByTestId('title-bar');
    const { x, width } = (await titleBar.boundingBox())!;
    expect([x, width]).toEqual([0, 390]);
    await titleBar.getByRole('button', { name: "Show playlist" }).click();
    await expect(page).toHaveURL(/#\/queue$/);
    await page.goBack();
    await titleBar.getByRole('button', { name: "Hide player" }).click();
    await expect(page).toHaveURL(/#\/settings/);
});

test("small screens have a title bar and a ghost that move with the music", async ({ page }) => {
    await page.route("**/api/audio/**", route => route.fulfill({ body: makeSilence(60), headers: { "Content-Type": "audio/wav", "Accept-Ranges": "bytes" } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/albums");
    const titleBar = page.getByTestId('title-bar');
    const ghost = page.getByTestId('mobile-ghost');
    await expect(titleBar).toHaveCount(1);
    await expect(titleBar).not.toHaveClass(/is-moving/);
    await expect(ghost.locator('pre')).toBeInViewport({ ratio: 1 });
    // It only blinks, the rest of it is still
    const getBody = async () => (await ghost.textContent())!.replace(/-(?=     -)|(?<=[O-]     )-/g, "O");
    const still = await getBody();
    await page.waitForTimeout(700);
    expect(await getBody()).toBe(still);

    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(titleBar).toHaveClass(/is-moving/);
    await expect.poll(getBody).not.toBe(still);

    // Tapping anywhere on the bar opens the player, and the arrow in the same place closes it
    await titleBar.click({ position: { x: 300, y: 16 } });
    await expect(page).toHaveURL(/#\/now-playing$/);
    await expect(titleBar).toHaveCount(1);
    await expect(titleBar).toHaveClass(/is-moving/);
    await expect(ghost).toBeInViewport({ ratio: 1 });
    await page.getByTestId('close-player').click();
    await expect(page.getByTestId('expand-player')).toBeVisible();

    // The ghost doesn't cover anything
    for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 360, height: 640 }]) {
        await page.setViewportSize(viewport);
        for (const name of ["search", "files", "artists", "albums", "playlists", "genres", "settings/preferences", "queue"]) {
            await page.goto(`/#/${name}`);
            await expect(ghost).toBeVisible();
            const getOverlaps = () => ghost.evaluate(ghost => {
                const g = ghost.querySelector("pre")!.getBoundingClientRect();
                return [...ghost.closest(".term-header")!.querySelectorAll("h2, button")].filter(e => {
                    const r = e.getBoundingClientRect();
                    return r.width && r.left < g.right && r.right > g.left && r.top < g.bottom && r.bottom > g.top;
                }).map(e => e.textContent);
            });
            // The page needs a moment to adapt to the new size
            await expect.poll(getOverlaps, `${name} at ${viewport.width}`).toEqual([]);
        }
    }
});

test("the icons for listeners bounce while there are any, until the list is opened", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let song: string | undefined;
    await page.route("**/api/listening", route => route.fulfill({ json: [{ username: "someone", song }] }));
    await page.goto("/#/albums");
    const listeners = page.getByTestId('listeners').getByRole('button');
    const countMoving = () => listeners.evaluate(e => e.getAnimations({ subtree: true }).filter(a => a.playState == "running").length);
    // Nobody is listening
    await expect(listeners).toContainText("0 listening");
    await expect(listeners).toContainText("1 online");
    await expect.poll(countMoving).toBe(1);

    song = "someone/plays/this.mp3";
    await page.reload();
    await expect(listeners).toContainText("1 listening");
    await expect.poll(countMoving).toBe(2);
    await listeners.click();
    await expect(page.getByTestId('listeners-popup')).toBeVisible();
    expect(await countMoving()).toBe(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('listeners-popup')).toBeHidden();
    await expect.poll(countMoving).toBe(0);

    await page.getByTestId('open-player').click();
    await expect(listeners).toHaveCount(1);
    await listeners.click();
    await expect(page.getByTestId('listener')).toHaveCount(1);
});

test("small text fits more on the screen", async ({ page }) => {
    await page.goto("/#/settings/preferences");
    const size = () => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    const normal = await size();
    await page.getByTestId('text-size').getByRole('button').click();
    await page.getByRole('option', { name: "Small" }).click();
    await expect.poll(size).toBeCloseTo(normal * 0.85, 1);
    await page.reload();
    await expect(page.getByTestId('text-size')).toContainText("Small");
    await expect.poll(size).toBeCloseTo(normal * 0.85, 1);
});

function makeSilence(seconds: number): Buffer {
    const rate = 8000;
    const wav = Buffer.alloc(44 + rate * seconds, 128);
    wav.write("RIFF", 0);
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(rate, 24);
    wav.writeUInt32LE(rate, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(rate * seconds, 40);
    return wav;
}

test("the menu fits any display, without a scrollbar or cutting off the ghost", async ({ page }) => {
    // A TV or a laptop with everything enlarged has as little room as a small window
    const sizes = [[2560, 1440], [1920, 1080], [1920, 950], [1440, 820], [1280, 800], [1280, 720], [1280, 600], [1097, 617], [960, 540], [960, 480]];
    for (const [theme, textScale] of [["ghost", 1], ["ghost", 0.85], ["ghost", 1.25], ["dark", 1]] as const) {
        await page.goto("/#/albums");
        await page.evaluate(([theme, textScale]) => {
            const { name } = JSON.parse(localStorage.getItem('current_user')!);
            localStorage.setItem(`${name}.theme`, String(theme));
            localStorage.setItem(`${name}.textScale`, String(textScale));
        }, [theme, textScale]);
        await page.reload();
        const menu = page.getByTestId('menu');
        for (const [width, height] of sizes) {
            await page.setViewportSize({ width, height });
            const message = `${theme}, ${width}x${height}, text ${textScale}`;
            await expect.poll(() => menu.evaluate(e => e.scrollHeight - e.clientHeight), message).toBeLessThanOrEqual(0);
            await expect(menu.getByTestId('settings'), message).toBeInViewport({ ratio: 1 });
            await expect(menu.getByTestId('profile-link'), message).toBeInViewport({ ratio: 1 });
            await expect(menu.getByTestId('logout'), message).toBeInViewport({ ratio: 0.99 });
            if (theme == "ghost" && height >= 720 && textScale <= 1) {
                await expect(menu.getByTestId('ghost'), message).toBeVisible();
            }
            if (await menu.getByTestId('ghost').isVisible()) {
                const [above, ghost, below] = await Promise.all(['settings', 'ghost', 'profile-link'].map(id => menu.getByTestId(id).boundingBox()));
                expect(ghost!.y, message).toBeGreaterThanOrEqual(above!.y + above!.height);
                expect(ghost!.y + ghost!.height, message).toBeLessThanOrEqual(below!.y);
            }
        }
    }
});

test("the volume is to the left of the playback buttons on computers", async ({ page }) => {
    for (const [width, height] of [[1920, 1080], [1280, 720], [960, 540]]) {
        await page.setViewportSize({ width, height });
        await page.goto("/#/albums");
        const player = page.getByTestId('player');
        const [volume, previous, next, bar] = await Promise.all([player.getByTestId('volume'), player.getByTestId('previous'), player.getByTestId('next'), player].map(l => l.boundingBox()));
        expect(volume!.x + volume!.width).toBeLessThan(previous!.x);
        expect(next!.x + next!.width).toBeLessThan(bar!.x + bar!.width);
    }
});

test("the ghost blinks without music, and not when movements are turned off", async ({ page }) => {
    test.setTimeout(20_000);
    await page.goto("/#/albums");
    const ghost = page.getByTestId('ghost');
    await expect(ghost).toHaveAttribute('data-eyes', 'open');
    // Checked in every frame, since a blink is short
    await page.waitForFunction(() => document.querySelector('[data-pw="ghost"]')?.getAttribute('data-eyes') == 'closed');
    await expect(ghost).toHaveAttribute('data-eyes', 'open');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const wasStill = await ghost.evaluate(ghost => new Promise(resolve => {
        const observer = new MutationObserver(() => resolve(false));
        observer.observe(ghost, { attributes: true, childList: true, subtree: true, characterData: true });
        setTimeout(() => resolve(true), 5500);
    }));
    expect(wasStill).toBe(true);
});

for (const { bpm, eyes, height, steps } of [
    { bpm: 90, eyes: /open|closed/, height: [0.35, 0.45], steps: [6, 10] },
    { bpm: 174, eyes: /squeezed/, height: [0.8, 0.9], steps: [11, 16] },
]) {
    test(`the ghost dances to the tempo of a song with ${bpm} BPM`, async ({ page }) => {
        await page.route("**/api/audio/**", route => route.fulfill({ body: makeSilence(60), headers: { "Content-Type": "audio/wav", "Accept-Ranges": "bytes" } }));
        await page.route("**/api/song_tags", route => route.fulfill({ json: (route.request().postDataJSON().paths as string[]).map(path => ({ path, bpm })) }));
        await page.goto("/#/albums");
        await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
        await page.getByTestId('queue-all').click();
        await expect(page.getByTestId('player-bpm').first()).toContainText(`${bpm} BPM`);
        await expect(page.getByTestId('title-bar')).toHaveClass(/is-moving/);
        const ghost = page.getByTestId('ghost');
        await expect(ghost).toHaveAttribute('data-eyes', eyes);
        const dance = await ghost.evaluate(ghost => new Promise<{ steps: number, height: number }>(resolve => {
            let steps = 0;
            let height = 0;
            const observer = new MutationObserver(() => {
                steps++;
                height = Math.max(height, -parseFloat((ghost as HTMLElement).style.translate.split(" ")[1] || "0"));
            });
            observer.observe(ghost, { attributes: true, attributeFilter: ["style"] });
            setTimeout(() => resolve({ steps, height }), 2500);
        }));
        expect(dance.height).toBeGreaterThan(height[0]);
        expect(dance.height).toBeLessThan(height[1]);
        expect(dance.steps).toBeGreaterThanOrEqual(steps[0]);
        expect(dance.steps).toBeLessThanOrEqual(steps[1]);
    });
}

// A short click on each beat, with noise in between
function makeBeat(bpm: number, seconds: number): Buffer {
    const wav = makeSilence(seconds);
    const beat = 60 / bpm * 8000;
    let noise = 1;
    for (let i = 44; i < wav.length; i++) {
        noise = noise * 16807 % 2147483647;
        const loudness = 3 + 110 * Math.exp(-((i - 44) % beat) / 200);
        wav[i] = Math.round(128 + loudness * (noise / 1073741824 - 1));
    }
    return wav;
}

test("the tempo of a song without a tag for it is worked out while it plays", async ({ page }) => {
    const audio = makeBeat(140, 60);
    await page.route("**/api/audio/**", route => {
        const [, first, last] = /bytes=(\d+)-(\d*)/.exec(route.request().headers()["range"] || "bytes=0-")!;
        const start = Number(first);
        const end = Math.min(last ? Number(last) : Infinity, audio.length - 1);
        return route.fulfill({
            status: 206,
            body: audio.subarray(start, end + 1),
            headers: { "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${audio.length}` },
        });
    });
    await page.route("**/api/song_tags", route => route.fulfill({ json: (route.request().postDataJSON().paths as string[]).map(path => ({ path })) }));
    await page.goto("/#/albums");
    await page.getByTestId('album').filter({ hasNotText: 'Remixes' }).first().getByTestId('album-art').click({ force: true });
    await page.getByTestId('queue-all').click();
    await expect(page.getByTestId('player-bpm').first()).toContainText("~140 BPM");
    await expect(page.getByTestId('ghost')).toHaveAttribute('data-eyes', 'squeezed');
});
