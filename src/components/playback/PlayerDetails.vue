<template>
    <!-- Kept away from the name of the song, which needs the space more -->
    <span class="inline-flex items-center" data-pw="player-details">
        <span v-text="fileType" title="File type" data-pw="player-file-extension" />
        <span v-if="tags.bpm && !hideBpm" class="whitespace-pre" v-text="`${fileType ? ' · ' : ''}${formatBPM(tags)} BPM`" data-pw="player-bpm" />
    </span>
</template>

<script setup lang="ts">
import { computed } from "vue";

import { getFileExtension } from "@/format";
import { formatBPM, useSongTags } from "@/song-tags";

const { path } = defineProps<{ path: string, hideBpm?: boolean }>();

const fileType = computed(() => getFileExtension(path).toUpperCase());
const tags = useSongTags(() => path);
</script>
