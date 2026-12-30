<template>
    <div class="flex flex-col">
        <PageHeader :title="name" back-to="/playlists" :actions="pageActions">
            <template #post-title>
                <VisibilityIcon v-if="playlist?.is_public != undefined" :is-public="playlist.is_public"
                    class="ml-3 shrink-0 !text-2xl" />
                <span v-if="playlist" class="ml-4 italic whitespace-nowrap text-xs text-ls-500 dark:text-ds-500"
                    v-text="formatLongDuration(playlist.duration)" />
            </template>
            <template v-if="!owner" #before-actions>
                <EditPlaylistButton :name="name" class="grow" />
            </template>
        </PageHeader>

        <PlaylistDescription v-if="playlist?.description != undefined" :name="name" :description="playlist.description"
            :editable="!owner" class="mb-6 -mt-3 shrink-0" />

        <div v-if="playlist" data-pw="playlist-info"
            class="mb-4 lg:mb-8 -mt-2 min-h-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div class="text-sm text-ls-500 dark:text-ds-400" :title="playlist.created_at ? `Created ${formatDate(playlist.created_at)}` : undefined"
                v-text="info" />
            <Toggle v-if="playlist.owner && !owner" :model-value="!playlist.is_public"
                @update:model-value="isPrivate => setVisibility(!isPrivate)"
                :disabled="isSavingVisibility" label="Private" data-pw="playlist-private"
                title="Private playlists can only be seen and played by you" />
        </div>

        <div v-if="songs.length" class="mb-4 lg:mb-8 basis-10 shrink-0 flex items-center justify-between">
            <div class="basis-0 grow max-h-6 mr-6 mt-1.5 overflow-hidden flex flex-wrap gap-2">
                <Badge v-for="genre of genres" :label="genre" :auto-color="true" @click="onGenreClicked(genre)" />
            </div>
            <Switch v-model="preferences.savedPlaylistDisplayMode"
                :items="[{ icon: 'view_headline', value: 'compact' }, { icon: 'view_list', value: 'tall' }]" />
        </div>

        <div v-show="songs?.length" data-pw="saved-playlist-songs" class="flex flex-col min-h-0">
            <SongList v-model="songs" :compact="preferences.savedPlaylistDisplayMode == 'compact'" invert-stripes show-bpm show-comment />
        </div>

        <div v-if="songs?.length" />

        <div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
            <Spinner />
        </div>

        <Error v-else-if="error">
            Something went wrong while retrieving this playlist.
        </Error>

        <div v-else class="grow flex items-start mt-40 short:mt-4 justify-center text-center">
            <BlankStateFiller icon="music_off">
                This playlist is empty.
            </BlankStateFiller>
        </div>

    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useTimestamp, watchImmediate } from '@vueuse/core';
import { useRouter } from 'vue-router';

import { getPlaylist } from '@/api/endpoints';
import Badge from '@/components/basic/Badge.vue';
import BlankStateFiller from '@/components/basic/BlankStateFiller.vue';
import Error from '@/components/basic/Error.vue';
import PageHeader, { PageAction } from '@/components/basic/PageHeader.vue';
import Spinner from '@/components/basic/Spinner.vue';
import Switch from '@/components/basic/Switch.vue';
import Toggle from '@/components/basic/Toggle.vue';
import SongList from '@/components/SongList.vue';
import EditPlaylistButton from '@/components/library/EditPlaylistButton.vue';
import PlaylistDescription from '@/components/library/PlaylistDescription.vue';
import VisibilityIcon from '@/components/library/VisibilityIcon.vue';
import { makeGenreURL } from '@/router';
import { formatDate, formatLongDuration, formatRecentDate, pluralize } from '@/format';
import notify from '@/notify';
import { usePlaybackStore } from '@/stores/playback';
import { makePlaybackName, usePlaylistsStore } from '@/stores/playlists';
import { usePreferencesStore } from '@/stores/preferences';
import { useUserStore } from '@/stores/user';

const router = useRouter();
const playback = usePlaybackStore();
const playlists = usePlaylistsStore();
const preferences = usePreferencesStore();
const user = useUserStore();

const props = defineProps<{
    name: string,
    // Only specified for playlists shared by other users
    owner?: string,
}>();

const pageActions = computed(() => {
    const actions: PageAction[] = [{ label: "Queue All", icon: "playlist_add", action: queue, testID: "queue-all" }];
    if (!props.owner) {
        actions.push({ label: "Delete", icon: "delete", action: deletePlaylist, danger: true, testID: "delete-playlist" });
    }
    return actions;
});

const isLoading = ref(false);
const error = ref(false);

const songs = computed(() => playlist.value?.songs.paths || []);

const genres = computed(() => {
    let entries = Object.entries(playlist.value?.num_songs_by_genre || {});
    let displayGenres = entries.map(([genre, count]) => ({ genre, count }));
    displayGenres.sort((a, b) => a.count - b.count).reverse();
    return displayGenres.map(({ genre }) => genre);
});

watchImmediate(() => [props.name, props.owner], async () => {
    error.value = false;
    try {
        isLoading.value = true;
        await playlists.fetchPlaylist(props.name, props.owner);
    } catch (e) {
        error.value = true;
    }
    isLoading.value = false;
});

const playlist = computed(() => playlists.find(props.name, props.owner));

const now = useTimestamp({ interval: 60 * 1000 });
const info = computed(() => {
    const { owner, owner_display_name, created_at } = playlist.value || {};
    const numSongs = songs.value.length;
    return [
        // Older servers don't mention the owner, but only list playlists from the current user
        `By ${owner_display_name || owner || user.name}`,
        created_at ? `Created ${formatRecentDate(created_at, now.value)}` : "Unknown creation date",
        `${numSongs} ${pluralize("song", numSongs)}`,
    ].join(" · ");
});

const isSavingVisibility = ref(false);
async function setVisibility(isPublic: boolean) {
    isSavingVisibility.value = true;
    try {
        await playlists.setVisibility(props.name, isPublic);
    } catch (e) {
        const throttle = false;
        notify("Playlist Error", null, "The visibility of this playlist could not be changed.", throttle);
    }
    isSavingVisibility.value = false;
}

function onGenreClicked(name: string) {
    router.push(makeGenreURL(name));
}

async function queue() {
    const songs = await listSongs();
    const wasEmpty = !playback.playlist.length;
    playback.queueTracks(songs);
    if (wasEmpty) {
        // Still the same playlist, so changes can be saved to it
        playback.setName(makePlaybackName(props.name, props.owner && (playlist.value?.owner_display_name || props.owner)));
    }
}

async function deletePlaylist() {
    await playlists.deletePlaylist(props.name);
    router.push("/playlists");
}

async function listSongs() {
    if (playlist.value) {
        return playlist.value.songs.paths;
    }
    return (await getPlaylist(props.name, props.owner)).songs.paths;
}
</script>
