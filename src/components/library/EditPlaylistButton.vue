<template>
    <Button v-bind="$attrs" :label="iconOnly ? undefined : 'Edit'" icon="edit" severity="secondary" :title="title" :aria-label="title"
        data-pw="edit-playlist" @click="edit" />
    <Teleport to="body">
        <!-- Keys typed here must not reach the shortcuts of the page -->
        <dialog v-if="isAsking" ref="dialog" aria-labelledby="edit-playlist-title" data-pw="edit-playlist-dialog" @close="isAsking = false"
            @keydown.stop @click.self="dialog?.close()"
            class="w-96 max-w-[calc(100vw-2rem)] p-0 rounded-md border border-ls-300 dark:border-ds-700 bg-ls-0 dark:bg-ds-900 text-ls-900 dark:text-ds-0 backdrop:bg-black/60">
            <form class="p-6 flex flex-col gap-4 text-sm" @submit.prevent="save">
                <h2 id="edit-playlist-title" class="term-title text-lg font-semibold">Save your songs first?</h2>
                <p class="[overflow-wrap:anywhere]">
                    {{ `“${playback.name || 'New Playlist'}” has ${playback.playlist.length} ${pluralize('song', playback.playlist.length)} and isn't saved. Editing “${name}” replaces them.` }}
                </p>
                <div>
                    <InputText v-model="newName" id="unsaved-playlist-name" label="Playlist Name" autofocus :error="isTaken" />
                    <p v-if="isTaken" role="alert" class="mt-2 text-xs text-red-600 dark:text-red-300">You already have a playlist with this name.</p>
                    <p v-else-if="isUpdate" class="mt-2 text-xs text-ls-500 dark:text-ds-400">Updates your saved playlist.</p>
                </div>
                <div class="flex flex-wrap justify-end gap-2">
                    <Button label="Cancel" severity="secondary" data-pw="cancel-edit-playlist" @click="dialog?.close()" />
                    <Button label="Don't Save" severity="secondary" data-pw="confirm-edit-playlist" :disabled="isSaving" @click="replace" />
                    <Button label="Save" type="submit" severity="primary" data-pw="save-before-edit" :disabled="!canSave" />
                </div>
            </form>
        </dialog>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";

import { getPlaylist } from "@/api/endpoints";
import Button from "@/components/basic/Button.vue";
import InputText from "@/components/basic/InputText.vue";
import { pluralize } from "@/format";
import { useMobileLayout } from "@/layout";
import notify from "@/notify";
import { usePlaybackStore } from "@/stores/playback";
import { usePlaylistsStore } from "@/stores/playlists";
import { usePreferencesStore } from "@/stores/preferences";

defineOptions({ inheritAttrs: false });

// Only for playlists from the current user
const props = defineProps<{ name: string, iconOnly?: boolean }>();

const isMobile = useMobileLayout();
const playback = usePlaybackStore();
const playlists = usePlaylistsStore();
const preferences = usePreferencesStore();
const router = useRouter();

const title = computed(() => `Edit ${props.name}`);
const dialog = useTemplateRef("dialog");
const isAsking = ref(false);
const isSaving = ref(false);

// The songs may come from a saved playlist, but must not end up in any other one
const newName = ref("");
const trimmedName = computed(() => newName.value.trim());
const isUpdate = computed(() => !!playback.name && trimmedName.value == playback.name && playlists.listing.some(p => p.name == playback.name));
const isTaken = computed(() => !isUpdate.value && playlists.listing.some(p => p.name == trimmedName.value));
const canSave = computed(() => !!trimmedName.value && !isTaken.value && !isSaving.value);

async function edit() {
    if (playback.playlist.length && playback.name == props.name) {
        // Already being edited
        showPlaylist();
    } else if (await hasUnsavedSongs()) {
        newName.value = playback.name;
        isAsking.value = true;
        await nextTick();
        dialog.value?.showModal();
    } else {
        await open();
    }
}

async function hasUnsavedSongs() {
    const paths = playback.playlist.map(e => e.path);
    if (!paths.length) {
        return false;
    }
    try {
        const listing = await playlists.fetchList();
        if (!playback.name || !listing.some(p => p.name == playback.name)) {
            return true;
        }
        const saved = (await getPlaylist(playback.name)).songs.paths;
        return saved.length != paths.length || saved.some((path, i) => path != paths[i]);
    } catch (e) {
        return true;
    }
}

async function save() {
    if (!canSave.value) {
        return;
    }
    const previousName = playback.name;
    isSaving.value = true;
    try {
        playback.setName(trimmedName.value);
        // Doesn't change who can see a playlist. New ones are private.
        await playlists.save();
    } catch (e) {
        playback.setName(previousName);
        dialog.value?.close();
        const throttle = false;
        notify("Playlist Error", null, "Your songs could not be saved, so they were not replaced.", throttle);
        return;
    } finally {
        isSaving.value = false;
    }
    await replace();
}

async function replace() {
    dialog.value?.close();
    await open();
}

async function open() {
    try {
        const { songs } = await getPlaylist(props.name);
        playback.openPlaylist(props.name, songs.paths);
    } catch (e) {
        const throttle = false;
        notify("Playlist Error", null, "This playlist could not be opened.", throttle);
        return;
    }
    showPlaylist();
}

function showPlaylist() {
    if (isMobile.value) {
        router.push("/queue");
    } else {
        preferences.setPlaylistCollapsed(false);
    }
}
</script>
