<template>
    <div class="flex flex-col">
        <div v-if="!song" class="grow flex items-center justify-center">
            <Spinner />
        </div>

        <div v-else class="flex flex-col min-h-0">
            <PageHeader :title="title" back-to="/files" class="hidden xl:inline-flex" />

            <div class="relative mt-10 lg:mt-11 xl:mt-0 mb-4 lg:mb-8">
                <!-- Narrow screens have no page header -->
                <BackButton fallback="/files" class="xl:hidden" />
                <MobileCorner class="-top-11" />
                <MobileListeners class="!absolute -top-9 left-14" />
                <InputText v-model="filter" id="filter" placeholder="Filter" icon="filter_alt" autofocus
                    clearable />
            </div>

            <div class="-mx-4 px-4 lg:-mx-8 lg:px-8 -mt-3 pt-3 min-h-0 overflow-y-auto">
                <div class="flex items-center gap-6 mb-8">
                    <div @click="onAlbumClicked" class="shrink-0 basis-24 rounded-lg shadow-md" :class="[
                        albumURL ? 'cursor-pointer origin-center transition-all ease-out duration-100 hover:opacity-90 hover:scale-125' : '',
                    ]
                        ">
                        <Draggable :disabled="!hasValidAlbum"
                            :make-payload="() => new DndPayloadAlbumKey(song?.album || '', mainArtists)">
                            <AlbumArt :url="artworkURLSmall" />
                            <template #drag-preview>
                                <div class="flex items-center gap-2">
                                    <div class="size-10">
                                        <AlbumArt :url="artworkURLTiny" />
                                    </div>
                                    <div class="max-w-80 font-medium text-sm" v-text="album" />
                                </div>
                            </template>
                        </Draggable>
                    </div>
                    <div class="min-w-0 flex flex-col gap-2">
                        <div v-text="title"
                            class="font-semibold [overflow-wrap:anywhere] text-ls-900 dark:text-ds-0" />
                        <div v-text="fileName" data-pw="file-name"
                            class="text-sm [overflow-wrap:anywhere] text-ls-500 dark:text-ds-400" />
                    </div>
                </div>

                <div v-for="section of filteredSections" :key="section.id" class="mb-12">
                    <SectionTitle v-if="section.title" :label="section.title" :icon="section.icon" />
                    <div :class="fieldListClass" :data-pw="section.id">
                        <SongField v-for="(field, index) of section.fields" :key="`${index}-${field.label}`"
                            :label="field.label" :values="field.values">
                            <template v-if="field.isGenres" #default="{ values }">
                                <div class="flex flex-wrap gap-2">
                                    <Badge v-for="value in values" :label="value.text" auto-color
                                        @click="onGenreClicked(value.text)" />
                                </div>
                            </template>
                        </SongField>
                    </div>
                </div>

                <div v-if="isReadingFile" class="flex mb-12 justify-center">
                    <Spinner />
                </div>

                <Error v-else-if="!metadata" class="mb-12">
                    Something went wrong while reading additional metadata from this file.
                </Error>

                <div v-else-if="!filteredSections.length" class="flex my-20 justify-center text-center">
                    <BlankStateFiller icon="filter_alt_off">
                        No properties match this filter.
                    </BlankStateFiller>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, shallowRef, ref } from 'vue';
import { watchImmediate } from '@vueuse/core';
import { useRouter } from 'vue-router';

import { makeThumbnailURL } from '@/api/endpoints';
import AlbumArt from '@/components/AlbumArt.vue';
import Badge from '@/components/basic/Badge.vue';
import BackButton from '@/components/basic/BackButton.vue';
import MobileCorner from '@/components/terminal/MobileCorner.vue';
import MobileListeners from '@/components/terminal/MobileListeners.vue';
import BlankStateFiller from '@/components/basic/BlankStateFiller.vue';
import Draggable from '@/components/basic/Draggable.vue';
import Error from '@/components/basic/Error.vue';
import InputText from '@/components/basic/InputText.vue';
import PageHeader from '@/components/basic/PageHeader.vue';
import SectionTitle from '@/components/basic/SectionTitle.vue';
import Spinner from '@/components/basic/Spinner.vue';
import SongField, { FieldValue } from '@/components/library/SongField.vue';
import { DndPayloadAlbumKey } from '@/dnd';
import { COMMENTS_LABEL, FileMetadata, MetadataField, readFileMetadata } from '@/file-metadata';
import { formatLongDuration, getFileExtension, getPathTail, isFakeArtist } from '@/format';
import { getLabel, useLabelRequests } from '@/labels';
import { useSongsStore } from '@/stores/songs';
import { makeAlbumURLFromSong, makeArtistURL, makeGenreURL } from '@/router';

const router = useRouter();
const songs = useSongsStore();

const props = defineProps<{
    path: string
}>();

const song = computed(() => songs.cache.get(props.path));

watchImmediate(() => props.path, () => {
    songs.request([props.path]);
});

useLabelRequests(() => song.value ? [song.value] : []);

const metadata = shallowRef<FileMetadata>();
const isReadingFile = ref(false);
let abortController: AbortController | undefined;

watchImmediate(() => props.path, async path => {
    abortController?.abort();
    const controller = new AbortController();
    abortController = controller;
    metadata.value = undefined;
    isReadingFile.value = true;
    try {
        const result = await readFileMetadata(path, controller.signal);
        if (!controller.signal.aborted) {
            metadata.value = result;
        }
    } catch (e) {
        if (!controller.signal.aborted) {
            console.log(`Could not read metadata from '${path}'`, e);
        }
    }
    if (!controller.signal.aborted) {
        isReadingFile.value = false;
    }
});

onUnmounted(() => abortController?.abort());

const fieldListClass = `
    divide-y divide-ls-100 dark:divide-ds-700
    even:*:bg-ls-0 odd:*:bg-ls-50
    dark:even:*:bg-ds-700/30 dark:odd:*:bg-ds-800/30`;

const fileName = computed(() => getPathTail(props.path));

interface Field {
    label: string,
    values: FieldValue[],
    isGenres?: boolean,
}

interface Section {
    id: string,
    title?: string,
    icon?: string,
    fields: Field[],
}

// Always present, unless the file could not be read
const comment = computed((): Field[] => {
    if (!metadata.value) {
        return isReadingFile.value ? [{ label: "Comment", values: [{ text: "…" }] }] : [];
    }
    const comments = metadata.value.details.find(f => f.label == COMMENTS_LABEL);
    return [makeField({ label: "Comment", values: comments?.values || ["None"] })];
});

const sections = computed((): Section[] => {
    if (!song.value) {
        return [];
    }

    const { artists, title, album, year, genres, composers, album_artists, track_number, disc_number, duration, lyricists } = song.value;
    const toArtists = (names?: string[]) => (names || []).map(text => ({ text, link: tryMakeArtistURL(text) }));
    const toText = (value?: string | number) => value ? [{ text: value.toString() }] : [];

    const indexed: Field[] = [
        { label: "Artists", values: toArtists(artists) },
        { label: "Title", values: toText(title) },
        { label: "Album", values: album ? [{ text: album, link: albumURL.value }] : [] },
        { label: "Year", values: toText(year) },
        { label: "Genres", values: (genres || []).map(text => ({ text })), isGenres: true },
        { label: "Composers", values: toArtists(composers) },
        { label: "Album artists", values: toArtists(album_artists) },
        { label: "Track number", values: toText(track_number) },
        { label: "Disc number", values: toText(disc_number) },
        { label: "Duration", values: toText(duration && formatLongDuration(duration)) },
        ...comment.value,
        { label: "Lyricists", values: toArtists(lyricists) },
        { label: "Label", values: toText(getLabel(song.value)) },
    ];

    const details = metadata.value?.details || [];
    const file: Field[] = [
        { label: "File name", values: toText(fileName.value) },
        { label: "Location", values: toText(props.path) },
    ];
    if (metadata.value) {
        file.push(...metadata.value.file.map(makeField));
    } else {
        file.push({ label: "File type", values: toText(getFileExtension(props.path).toUpperCase()) });
    }

    return [
        {
            id: "song-properties",
            fields: [...indexed.filter(f => f.values.length), ...details.filter(f => f.label != COMMENTS_LABEL).map(makeField)],
        },
        { id: "file-properties", title: "File", icon: "audio_file", fields: file },
        { id: "file-tags", title: "All Tags", icon: "sell", fields: (metadata.value?.tags || []).map(makeField) },
    ];
});

const filter = ref("");
const filteredSections = computed(() => {
    const query = filter.value.trim().toLowerCase();
    return sections.value.map(section => ({
        ...section,
        fields: section.fields.filter(({ label, values }) =>
            [label, ...values.map(v => v.text)].some(text => text.toLowerCase().includes(query))
        ),
    })).filter(section => section.fields.length);
});

function makeField({ label, values }: MetadataField): Field {
    // Lay out long-form text (eg. comments, lyrics) as paragraphs
    if (values.some(v => v.includes("\n"))) {
        return { label, values: [{ text: values.join("\n\n") }] };
    }
    return { label, values: values.map(text => ({ text })) };
}

const title = computed(() => song.value?.title || "Unknown Song");
const album = computed(() => song.value?.album || "Unknown Album");
const artworkURLSmall = computed(() => song.value?.artwork ? makeThumbnailURL(song.value.artwork, "small") : undefined);
const artworkURLTiny = computed(() => song.value?.artwork ? makeThumbnailURL(song.value.artwork, "tiny") : undefined);

const mainArtists = computed(() => {
    if (!song.value) {
        return [];
    }
    if (song.value.album_artists?.length) {
        return song.value.album_artists;
    } else if (song.value.artists?.length) {
        return song.value.artists;
    }
    return [];
});

const albumURL = computed(() => {
    if (!song.value) {
        return undefined;
    }
    return makeAlbumURLFromSong(song.value);
});

const hasValidAlbum = computed(() => albumURL.value !== undefined);

function tryMakeArtistURL(artist: string) {
    if (isFakeArtist(artist)) {
        return undefined;
    }
    return makeArtistURL(artist);
}

function onAlbumClicked() {
    if (!albumURL.value) {
        return;
    }
    router.push(albumURL.value);
}

function onGenreClicked(name: string) {
    router.push(makeGenreURL(name));
}
</script>
