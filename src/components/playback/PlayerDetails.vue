<template>
    <!-- Kept away from the name of the song, which needs the space more -->
    <span class="inline-flex items-center" data-pw="player-details">
        <span v-text="fileType" title="File type" data-pw="player-file-extension" />
        <span v-if="tags.bpm && !hideBpm" class="whitespace-pre" v-text="`${fileType ? ' · ' : ''}${tags.bpm} BPM`" data-pw="player-bpm" />
        <CommentNote v-if="tags.comment" :comment="tags.comment" small class="ml-2 !h-5" />
    </span>
</template>

<script setup lang="ts">
import { computed } from "vue";

import CommentNote from "@/components/library/CommentNote.vue";
import { getFileExtension } from "@/format";
import { useSongTags } from "@/song-tags";

const { path } = defineProps<{ path: string, hideBpm?: boolean }>();

const fileType = computed(() => getFileExtension(path).toUpperCase());
const tags = useSongTags(() => path);
</script>
