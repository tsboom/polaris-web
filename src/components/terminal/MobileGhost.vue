<template>
    <!-- Drawn larger than it is displayed, since some phones enlarge tiny text -->
    <div v-if="preferences.showArt && large" class="w-[6.25rem] h-24 pointer-events-none" aria-hidden="true" data-pw="mobile-ghost">
        <div class="w-max origin-top-left scale-[0.8]">
            <Ghost :moving="isPlaying" class="text-[0.625rem] font-bold" />
        </div>
    </div>
    <div v-else-if="preferences.showArt" class="w-10 h-9 min-[380px]:w-[3.25rem] min-[380px]:h-12 short:!w-10 short:!h-9 pointer-events-none max-[359px]:hidden" aria-hidden="true" data-pw="mobile-ghost">
        <div class="w-max origin-top-left scale-[0.3] min-[380px]:scale-[0.4] short:!scale-[0.3]">
            <Ghost :moving="isPlaying" class="text-[0.625rem] font-bold [-webkit-text-stroke:1.25px_currentColor]" />
        </div>
    </div>
</template>

<script setup lang="ts">
import Ghost from "@/components/terminal/Ghost.vue";
import { isPlaying } from "@/player-controls";
import { usePreferencesStore } from "@/stores/preferences";

defineProps<{ large?: boolean }>();

const preferences = usePreferencesStore();
</script>
