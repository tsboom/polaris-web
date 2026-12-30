<template>
    <div class="relative lg:static flex gap-4 items-center justify-center lg:justify-end">
        <!-- Next to the buttons on small screens, which keeps these in the middle -->
        <div v-if="error || debouncedBuffering" :class="{ 'absolute left-2': compact }" data-pw="player-status">
            <PlaybackError v-if="error" :error="error" />
            <Spinner v-else class="text-ls-700 dark:text-ls-500" />
        </div>
        <div v-if="canSetVolume && !compact" class="flex items-center gap-0.5" data-pw="volume">
            <button type="button" @click="toggleMute" :aria-label="isQuiet ? 'Unmute' : 'Mute'" class="flex"
                :class="isQuiet ? '-translate-x-0.5 text-ls-500 dark:text-ls-500' : 'text-ls-900 dark:text-ds-200'">
                <Icon :name="isQuiet ? (preferences.isTerminal ? 'volume_off' : 'volume_mute') : 'volume_down'" real />
            </button>
            <Slider class="w-20" aria-label="Volume" v-model="volume" />
        </div>
        <div class="flex gap-2 items-center">

            <button type="button" @click="skipPrevious" :aria-disabled="!playback.hasPrevious()" aria-label="Previous song" data-pw="previous"
                class="size-9 mb-0.5 text-3xl text-center rounded-lg border border-ls-0 dark:border-ds-900 active:py-px"
                :class="playback.hasPrevious() ? skipClass : disabledSkipClass">
                <Icon name="skip_previous" />
            </button>

            <button type="button" @click="togglePlayback" :aria-disabled="!playback.currentTrack || !!error" :aria-label="paused ? 'Play' : 'Pause'" data-pw="toggle-playback"
                class="term-play py-1 size-12 text-4xl text-center text-accent-0 rounded-full
                ring-accent-500 dark:ring-accent-600 ring-offset-4 ring-offset-ls-0 dark:ring-offset-ds-900
                active:pt-[5px]"
                :class="(playback.currentTrack && !error)
                    ? 'cursor-pointer bg-accent-600 dark:bg-accent-700 hover:bg-accent-500 dark:hover:bg-accent-600 hover:ring-2'
                    : 'active:pointer-events-none cursor-not-allowed text-ls-200 bg-ls-400 dark:text-ds-600 dark:bg-ds-800'">
                <Icon :name="paused ? 'play_arrow' : 'pause'" real />
            </button>

            <button type="button" @click="skipNext" :aria-disabled="!playback.hasNext()" aria-label="Next song" data-pw="next"
                class="size-9 mb-0.5 text-3xl text-center rounded-lg border border-ls-0 dark:border-ds-900 active:pt-px"
                :class="playback.hasNext() ? skipClass : disabledSkipClass">
                <Icon name="skip_next" />
            </button>

        </div>

        <VolumeButton v-if="canSetVolume && compact" v-model="volume" @toggle-mute="toggleMute" class="!absolute right-0" />
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, ref, watch } from "vue";
import { refDebounced } from "@vueuse/core";

import Slider from "@/components/basic/Slider.vue";
import Spinner from "@/components/basic/Spinner.vue";
import VolumeButton from "@/components/playback/VolumeButton.vue";
import PlaybackError from "@/components/playback/PlaybackError.vue";
import { usePlaybackStore } from "@/stores/playback";
import { usePreferencesStore } from "@/stores/preferences";

const playback = usePlaybackStore();
const preferences = usePreferencesStore();

const props = defineProps<{
    buffering: boolean,
    error: string | null,
    paused: boolean,
    // On small screens, where the player fills the screen
    compact?: boolean,
}>();

const volume = defineModel<number>("volume", { required: true, });

const emit = defineEmits<{
    "previous": [],
    "next": [],
    "pause": [],
    "play": [],
}>();

// iPhones and iPads only let their own buttons change the volume
const canSetVolume = (() => {
    const audio = new Audio();
    audio.volume = 0.5;
    return audio.volume == 0.5;
})();

const debouncedVolume = refDebounced(volume, 100);
const savedVolume = ref(volume.value);
const isQuiet = computed(() => volume.value == 0);

watch(debouncedVolume, () => {
    if (debouncedVolume.value > 0) {
        savedVolume.value = debouncedVolume.value;
    }
});

const bufferingRef = computed(() => props.buffering);
const debouncedBuffering = refDebounced(bufferingRef, 100);

const skipClass = "cursor-pointer text-ls-900 dark:text-ds-0 hover:border-ls-200 dark:hover:border-ds-700 hover:bg-ls-50 dark:hover:bg-white/5";
const disabledSkipClass = "active:pointer-events-none cursor-not-allowed text-ls-400 dark:text-ds-700";

function togglePlayback() {
    if (!playback.currentTrack || props.error) {
        return;
    }
    if (props.paused) {
        emit("play");
    } else {
        emit("pause");
    }
}

async function skipPrevious() {
    emit("previous");
}

async function skipNext() {
    emit("next");
}

function toggleMute() {
    if (volume.value > 0) {
        volume.value = 0;
    } else {
        volume.value = savedVolume.value;
    }
}
</script>
