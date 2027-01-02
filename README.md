# Polaris-web, with a ghost

A web client for the [Polaris](https://github.com/agersant/polaris) music server, with a terminal look, a phone layout and more ways to browse a large collection.

**This is a fork of [agersant/polaris-web](https://github.com/agersant/polaris-web) by [Antoine Gersant](https://github.com/agersant)**, who created Polaris and its web client. Most of what makes this work is the original project. If you are looking for the official version, or want to support Polaris, please go there. This fork is not affiliated with it, so please don't report problems with this version to the original project.

![Albums in the Ghost theme, with a song playing](docs/screenshots/albums.png)

## What this fork adds

- **Ghost themes:** a terminal look in dark, light and high contrast, with an ASCII ghost that dances while music plays. The original themes are still there.
- **Phones and tablets:** a layout for small screens that works by touch.
- **Browsing:** an LPs tab, a Mixes page with files over 30 minutes, a sortable table of all songs, albums sorted by title or artist, a strip of letters next to long lists, and a file type filter on albums.
- **Filters:** by genre and by year, next to the text filter of each list.
- **Collections:** each person can turn music sources on or off in the settings, to only see some of the music.
- **Song details:** file type, BPM, record label and comments, which show up as sticky notes.
- **Player:** a waveform that follows the loudness of the music, and smoother playback of lossless files on slow connections. When nothing is left in the playlist, random songs from the library keep playing.
- **Playlists:** public playlists and descriptions. Playing a song from an album doesn't replace your playlist.
- **Accounts:** people can choose a display name and change their own password.
- **Who is online:** see who else is listening, and to what.
- **Install as an app:** over https, Chrome and Edge can install it with its own window and icon.
- **Keyboard and motion:** single-key shortcuts that can be turned off, and no animations if your system asks for reduced motion.

## Screenshots

The music in these pictures is made up.

| An album | Ghost Daylight |
| --- | --- |
| ![An album in the Ghost theme](docs/screenshots/album.png) | ![Albums in the Ghost Daylight theme](docs/screenshots/light.png) |

| Mixes, with filters by genre and year | Dark, one of the original themes |
| --- | --- |
| ![A table of mixes](docs/screenshots/mixes.png) | ![Albums in the Dark theme](docs/screenshots/dark.png) |

On a phone:

<img src="docs/screenshots/phone-albums.png" width="240" alt="Albums on a phone"> <img src="docs/screenshots/phone-mixes.png" width="240" alt="Mixes on a phone"> <img src="docs/screenshots/phone-player.png" width="240" alt="The player on a phone">

## Using it

This version is made for the matching server fork, [tsboom/polaris](https://github.com/tsboom/polaris). Public playlists, playlist descriptions, AIFF playback, mixes, genre filters, choosing collections, display names, changing your own password and the list of who is online need changes from that server.

1. Install [Node.js](https://nodejs.org) version 22 or more.
2. Build the web client:
   ```sh
   git clone https://github.com/tsboom/polaris-web.git
   cd polaris-web
   npm install
   npm run build
   ```
3. Start Polaris with `-w` followed by the path of the `dist` directory.

To show your own name instead of Polaris, set `VITE_SITE_NAME` when building, such as `VITE_SITE_NAME="My Music" npm run build`.

To work on the code, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and license

Polaris and Polaris-web were created by [Antoine Gersant](https://github.com/agersant) and [their contributors](https://github.com/agersant/polaris-web/graphs/contributors). The changes in this fork are by [tsboom](https://github.com/tsboom).

Like the original, this project is available under the [MIT License](LICENSE).
