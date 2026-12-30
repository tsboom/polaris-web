import { test, expect } from '@playwright/test';

import { filterByFileType, getPreferredTypes, isHomeAddress, listFileTypes } from '../src/file-types';

const song = (path: string, track_number: number, duration?: number, title = `Song ${track_number}`) => ({ path, track_number, duration, title, artists: ["Band"] });

const songs = [
    song("a/1.aiff", 1), song("a/1.flac", 1, 60), song("a/1.mp3", 1, 60),
    song("a/2.flac", 2, 60), song("a/2.mp3", 2, 60),
    song("a/3.aif", 3),
    song("a/4.aiff", 4), song("b/four.mp3", 4, 60),
    song("a/5.mp3", 5, 60), song("b/5.flac", 5, 300),
];

const filter = (type: string, preferred: string[]) => filterByFileType(songs, type, preferred).map(s => s.path);

test("lists each song once in the chosen file type, or the best other one", () => {
    const home = getPreferredTypes(true, true);
    expect(filter("AIFF", home)).toEqual(["a/1.aiff", "a/2.flac", "a/3.aif", "a/4.aiff", "a/5.mp3", "b/5.flac"]);
    expect(filter("FLAC", home)).toEqual(["a/1.flac", "a/2.flac", "a/3.aif", "a/4.aiff", "a/5.mp3", "b/5.flac"]);
    const away = getPreferredTypes(true, false);
    expect(filter("MP3", away)).toEqual(["a/1.mp3", "a/2.mp3", "a/3.aif", "b/four.mp3", "a/5.mp3", "b/5.flac"]);
});

test("prefers MP3 only on phones away from home", () => {
    expect(listFileTypes(songs, getPreferredTypes(true, false))[0]).toBe("MP3");
    expect(listFileTypes(songs, getPreferredTypes(true, true))).toEqual(["AIFF", "FLAC", "MP3"]);
    expect(listFileTypes(songs, getPreferredTypes(false, false))[0]).toBe("AIFF");
    expect(listFileTypes([song("a.mp3", 1), song("b.flac", 2)], getPreferredTypes(false, true))[0]).toBe("FLAC");
});

test("recognizes home addresses", () => {
    for (const home of ["localhost", "192.168.0.2", "10.0.0.2", "172.16.0.1", "music", "music.local"]) {
        expect(isHomeAddress(home), home).toBe(true);
    }
    for (const away of ["music.example.com", "172.32.0.1", "8.8.8.8", "10.example.com"]) {
        expect(isHomeAddress(away), away).toBe(false);
    }
});

test("Every song shows its file type", async ({ page }) => {
    const fileType = /^(AIFF|APE|FLAC|M4A|MP3|MPC|OGG|OPUS|WAV)$/;
    await page.goto("/");
    await page.getByTestId('clear-playlist').click({ force: true });
    await page.getByTestId('sidebar').getByTestId('artists').click();
    await page.getByText('Khemmis', { exact: true }).click();
    await page.getByTestId('album').filter({ hasText: 'Hunted' }).getByTestId('album-art').click({ force: true });
    await expect(page.getByTestId('album-song-file-type')).toHaveText(Array(5).fill(fileType));
    await page.getByTestId('play-all').click();
    await expect(page.getByTestId('playlist-song').getByTestId('song-file-type')).toHaveText(Array(5).fill(fileType));
});
