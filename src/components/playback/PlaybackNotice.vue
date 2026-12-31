<template>
    <div role="status" data-pw="playback-notice" class="flex items-center gap-1 max-w-[calc(100vw-1rem)] p-1 rounded-md shadow-lg text-sm
        border border-ls-200 dark:border-ds-700 bg-ls-0 dark:bg-ds-800 text-ls-900 dark:text-ds-200">
        <span v-if="reconnecting" class="px-2 py-1">Connection lost. Trying again...</span>
        <template v-else>
            <Button :label="`Continue at ${formatDuration(playback.elapsedSeconds)}`" icon="play_arrow" data-pw="continue-playback" @click="emit('continue')" />
            <Button icon="close" severity="tertiary" title="Dismiss" aria-label="Dismiss" data-pw="dismiss-continue" @click="emit('dismiss')" />
        </template>
    </div>
</template>

<script setup lang="ts">
import Button from "@/components/basic/Button.vue";
import { formatDuration } from "@/format";
import { usePlaybackStore } from "@/stores/playback";

const playback = usePlaybackStore();

defineProps<{
    // Otherwise the song is waiting for a click, which browsers may insist on before they play sound
    reconnecting: boolean,
}>();

const emit = defineEmits<{
    "continue": [],
    "dismiss": [],
}>();
</script>
