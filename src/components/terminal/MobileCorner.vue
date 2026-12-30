<template>
    <!-- Larger screens have the bar at the bottom and the playlist panel instead -->
    <div v-if="isVisible" class="absolute right-0 z-10 flex gap-2" data-pw="corner">
        <Listeners compact />
        <button type="button" @click="togglePlaylist" :title="label" :aria-label="label" data-pw="corner-playlist"
            class="size-9 shrink-0 flex items-center justify-center border"
            :class="isOpen ? 'border-accent-600 bg-accent-600 text-ls-0 dark:text-ds-900' : 'border-ls-300 dark:border-ds-700 text-ls-700 dark:text-ds-200'">
            <Icon name="queue_music" real />
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";

import Icon from "@/components/basic/Icon.vue";
import Listeners from "@/components/terminal/Listeners.vue";
import { useMobileLayout } from "@/layout";
import { usePreferencesStore } from "@/stores/preferences";

const route = useRoute();
const router = useRouter();
const isMobile = useMobileLayout();
const { isTerminal } = storeToRefs(usePreferencesStore());
const isVisible = computed(() => isMobile.value && isTerminal.value);

const isOpen = computed(() => route.path == "/queue");
const label = computed(() => isOpen.value ? "Hide playlist" : "Show playlist");

function togglePlaylist() {
    if (!isOpen.value) {
        router.push("/queue");
    } else if (history.state?.back) {
        router.back();
    } else {
        router.push("/files");
    }
}
</script>
