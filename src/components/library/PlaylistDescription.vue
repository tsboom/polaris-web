<template>
    <form v-if="draft != undefined" @submit.prevent="save" @keydown.esc="cancel" class="flex flex-col gap-3">
        <TextArea v-model="draft" id="playlist-description" placeholder="Describe this playlist" autofocus />
        <div class="flex gap-2">
            <Button type="submit" label="Save" icon="save" :disabled="isSaving" data-pw="save-description" />
            <Button label="Cancel" severity="secondary" @click="cancel" data-pw="cancel-description" />
        </div>
    </form>
    <div v-else-if="description" class="flex items-start gap-2">
        <div class="min-w-0 max-h-40 overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-6 text-ls-700 dark:text-ds-300"
            v-text="description" data-pw="playlist-description" />
        <Button v-if="editable" icon="edit" severity="tertiary" size="sm" class="shrink-0 -mt-1" @click="edit"
            title="Edit description" aria-label="Edit description" data-pw="edit-description" />
    </div>
    <Button v-else-if="editable" label="Add a description" icon="edit" severity="tertiary" class="self-start -ml-2.5"
        @click="edit" data-pw="edit-description" />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

import Button from '@/components/basic/Button.vue';
import TextArea from '@/components/basic/TextArea.vue';
import notify from '@/notify';
import { usePlaylistsStore } from '@/stores/playlists';

const playlists = usePlaylistsStore();

const props = defineProps<{
    name: string,
    description: string,
    editable: boolean,
}>();

// Only defined while editing
const draft = ref<string | undefined>();
const isSaving = ref(false);

watch(() => [props.name, props.editable], cancel);

function edit() {
    draft.value = props.description;
}

function cancel() {
    draft.value = undefined;
}

async function save() {
    if (draft.value == undefined || isSaving.value) {
        return;
    }
    const { name } = props;
    isSaving.value = true;
    try {
        await playlists.setDescription(name, draft.value.trim());
        if (name == props.name) {
            cancel();
        }
    } catch (e) {
        const throttle = false;
        notify("Playlist Error", null, "The description of this playlist could not be saved.", throttle);
    }
    isSaving.value = false;
}
</script>
