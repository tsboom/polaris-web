<template>
    <!-- Larger screens have this in the bar at the bottom -->
    <Listeners v-if="isMobile && preferences.isTerminal" compact />
</template>

<script setup lang="ts">
import Listeners from "@/components/terminal/Listeners.vue";
import { useMobileLayout } from "@/layout";
import { usePreferencesStore } from "@/stores/preferences";

const isMobile = useMobileLayout();
const preferences = usePreferencesStore();
</script>
