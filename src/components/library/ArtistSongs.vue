<template>
    <div class="flex flex-col">
        <SectionTitle label="All Songs" class="h-10 shrink-0">
            <ButtonGroup>
                <Button icon="play_arrow" severity="secondary" size="sm" :disabled="!paths.length" @click="play" />
                <Button icon="playlist_add" severity="secondary" size="sm" :disabled="!paths.length" @click="queue" />
            </ButtonGroup>
        </SectionTitle>

        <div v-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
            <Spinner />
        </div>

        <Error v-else-if="error">
            Something went wrong while listing songs.
        </Error>

        <SongList v-else-if="paths.length && (isMobile || isTouch)" v-model="paths" :compact="false" class="grow min-h-0">
            <template #default="{ path, index, selected, focused }">
                <SongListRow :path="path" :index="index" :compact="false" :selected="selected" :focused="focused" show-bpm />
            </template>
        </SongList>

        <!-- Scrolls sideways when there isn't enough room for every column -->
        <div v-else-if="paths.length" class="grow min-h-0 -mx-4 px-4 overflow-x-auto overflow-y-hidden">
            <div class="h-full min-w-[39rem] flex flex-col" data-pw="artist-songs" :style="columnStyle">
                <div class="shrink-0 -mx-4 px-4 overflow-hidden [scrollbar-gutter:stable]">
                    <div ref="header" class="px-3 pb-2 flex gap-3 text-xs font-semibold whitespace-nowrap
                        border-b border-ls-200 dark:border-ds-700
                        text-ls-500 dark:text-ds-400">
                        <div :class="artistSongColumns.add" />
                        <div v-for="column of columns" :key="column.key" :class="artistSongColumns[column.key]">
                            <Icon name="sticky_note_2" v-if="column.key == 'comment'" class="!text-base !leading-none
                                block text-center" title="Comment" />
                            <SortButton v-else v-model="sort" :sort-key="column.key" :label="column.label"
                                :align-right="column.alignRight" />
                        </div>
                    </div>
                </div>
                <SongList v-model="paths" compact :get-row-height="path => rowHeights.get(path) || 0" class="grow min-h-0 [scrollbar-gutter:stable]">
                    <template #default="{ path, index, selected, focused }">
                        <ArtistSongRow :path="path" :artist="artist" :index="index" :selected="selected"
                            :focused="focused" />
                    </template>
                </SongList>
            </div>
        </div>

        <div v-else class="grow flex mt-40 short:mt-4 items-start justify-center text-center">
            <BlankStateFiller icon="music_off">
                No songs found.
            </BlankStateFiller>
        </div>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, ref, useTemplateRef, watch } from 'vue';
import { useElementSize, watchImmediate } from '@vueuse/core';

import { AlbumHeader, Song } from '@/api/dto';
import { getAlbum } from '@/api/endpoints';
import BlankStateFiller from '@/components/basic/BlankStateFiller.vue';
import Button from '@/components/basic/Button.vue';
import ButtonGroup from '@/components/basic/ButtonGroup.vue';
import Error from '@/components/basic/Error.vue';
import SectionTitle from '@/components/basic/SectionTitle.vue';
import SortButton from '@/components/basic/SortButton.vue';
import Spinner from '@/components/basic/Spinner.vue';
import ArtistSongRow, { artistSongColumns, formatFullTitle } from '@/components/library/ArtistSongRow.vue';
import { countLines, useFittedColumns } from '@/columns';
import SongList from '@/components/SongList.vue';
import SongListRow from '@/components/SongListRow.vue';
import { formatTitle, getFileExtension } from '@/format';
import { useHistory } from '@/history';
import { getLabel, useLabelRequests } from '@/labels';
import { useMobileLayout, useTouch } from '@/layout';
import { getSongTags, useSongTagRequests } from '@/song-tags';
import { compareValues, SortState, SortValue } from '@/sort';
import { usePlaybackStore } from '@/stores/playback';

const isMobile = useMobileLayout();
const isTouch = useTouch();
const playback = usePlaybackStore();

const props = defineProps<{
    artist: string,
    albums: AlbumHeader[],
}>();

type SortKey = Exclude<keyof typeof artistSongColumns, "add" | "comment">;

const columns: { key: SortKey | "comment", label: string, alignRight?: boolean }[] = [
    { key: "track", label: "Track", alignRight: true },
    { key: "title", label: "Title" },
    { key: "bpm", label: "BPM", alignRight: true },
    { key: "duration", label: "Length", alignRight: true },
    { key: "album", label: "Album" },
    { key: "year", label: "Year" },
    { key: "label", label: "Label" },
    { key: "comment", label: "Comment" },
    { key: "type", label: "Type" },
];

const songs = ref<Song[]>([]);
const paths = ref<string[]>([]);
const sort = ref<SortState<SortKey>>({ key: "year", descending: false });
const isLoading = ref(false);
const error = ref(false);

// Space used by the other columns, and the gaps between all of them
const fixedWidth = 284 + 9 * 12;
const { width: headerWidth } = useElementSize(useTemplateRef<HTMLElement>("header"));
const columnWidths = useFittedColumns(() => ({
    title: songs.value.map(s => formatFullTitle(s, props.artist)),
    album: ["Album ↑", ...songs.value.map(s => s.album || "")],
    label: ["Label ↑", ...songs.value.map(getLabel)],
}), () => headerWidth.value - fixedWidth);

const columnStyle = computed(() =>
    Object.fromEntries(Object.entries(columnWidths.value).map(([name, width]) => [`--column-${name}`, `${width}px`])));

const rowHeights = computed(() => {
    const { title, album, label } = columnWidths.value;
    return new Map(songs.value.map(s => {
        const numLines = Math.max(
            countLines(formatFullTitle(s, props.artist), title - 1),
            countLines(s.album || "", album - 1),
            countLines(getLabel(s), label - 1),
        );
        return [s.path, Math.max(32, numLines * 14 + 8)];
    }));
});

useHistory("artist-songs", [sort]);

useLabelRequests(songs);

// Rows read their own tags, but sorting needs those of every song
useSongTagRequests(computed(() => sort.value.key == "bpm" ? songs.value.map(s => s.path) : []));
const sortedBPMs = computed(() => sort.value.key == "bpm" ? songs.value.map(s => getSongTags(s.path).bpm).join() : "");

// Labels aren't immediately available for all songs
const sortedLabels = computed(() => sort.value.key == "label" ? JSON.stringify(songs.value.map(getLabel)) : "");

watch([songs, sort, sortedLabels, sortedBPMs], () => {
    const sorted = [...songs.value].sort(compareSongs);
    paths.value = [...new Set(sorted.map(s => s.path))];
}, { flush: "sync" });

watchImmediate(() => props.albums, async (albums) => {
    isLoading.value = true;
    error.value = false;
    songs.value = [];
    try {
        const results = await Promise.all(albums.map(a => getAlbum({ name: a.name, artists: a.main_artists })));
        if (albums !== props.albums) {
            return;
        }
        // Albums can include songs this artist had no part in (eg. compilations)
        songs.value = results.flatMap(a => a.songs).filter(isByArtist);
    } catch (e) {
        if (albums !== props.albums) {
            return;
        }
        error.value = true;
    }
    isLoading.value = false;
});

function isByArtist(song: Song) {
    const name = props.artist.toLowerCase();
    return [song.artists, song.album_artists, song.composers, song.lyricists]
        .some(names => names?.some(n => n.toLowerCase() == name));
}

function getSortValue(song: Song, key: SortKey): SortValue {
    switch (key) {
        case "year": return song.year || undefined;
        case "album": return song.album;
        case "track": return song.track_number ? (song.disc_number || 0) * 10000 + song.track_number : undefined;
        case "title": return formatTitle(song);
        case "label": return getLabel(song) || undefined;
        case "type": return getFileExtension(song.path).toLowerCase();
        case "bpm": return getSongTags(song.path).bpm;
        case "duration": return song.duration || undefined;
    }
}

function compareSongs(a: Song, b: Song) {
    const { key, descending } = sort.value;
    return compareBy(a, b, key, descending)
        // Ties are always listed chronologically
        || compareBy(a, b, "year")
        || compareBy(a, b, "album")
        || compareBy(a, b, "track")
        || a.path.localeCompare(b.path);
}

function compareBy(a: Song, b: Song, key: SortKey, descending = false) {
    return compareValues(getSortValue(a, key), getSortValue(b, key), descending);
}

function play() {
    playback.clear();
    playback.stop();
    playback.queueTracks(paths.value);
}

function queue() {
    playback.queueTracks(paths.value);
}
</script>
