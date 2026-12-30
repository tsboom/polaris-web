<template>
    <!-- Larger screens have this in the bar at the bottom -->
    <Listeners v-if="isVisible" compact class="absolute right-0" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";

import Listeners from "@/components/terminal/Listeners.vue";
import { useMobileLayout } from "@/layout";
import { usePreferencesStore } from "@/stores/preferences";

const isMobile = useMobileLayout();
const { isTerminal } = storeToRefs(usePreferencesStore());
const isVisible = computed(() => isMobile.value && isTerminal.value);
</script>
