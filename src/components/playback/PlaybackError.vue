<template>
    <div ref="container" class="lg:relative flex items-center" data-pw="playback-error" @mouseenter="hovered = true"
        @mouseleave="hovered = false" @keydown.esc="pinned = false">
        <button type="button" @click="pinned = !pinned" aria-label="Show playback error" :aria-expanded="visible"
            class="flex rounded-full outline-none focus-visible:ring-2 ring-red-500 dark:ring-red-700">
            <Icon name="error_outline" class="text-red-500 dark:text-red-700" />
        </button>
        <!-- Padding rather than margin, so that the pointer can move from the icon to the message -->
        <div v-show="visible" class="absolute z-20 bottom-full left-1/2 -translate-x-1/2 pb-2 w-72 max-w-[80vw]">
            <div data-pw="playback-error-message" class="px-3 py-2 rounded-md shadow-lg
                text-sm text-left whitespace-normal break-words
                border border-ls-200 dark:border-ds-700
                bg-ls-0 dark:bg-ds-800 text-ls-900 dark:text-ds-200">
                {{ error }}
            </div>
        </div>
        <span role="alert" class="sr-only">{{ error }}</span>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, ref, useTemplateRef, watch } from "vue";
import { onClickOutside } from "@vueuse/core";

const props = defineProps<{ error: string }>();

const container = useTemplateRef("container");
const hovered = ref(false);
const pinned = ref(false); // Touch screens have no hover, so a tap also shows the message
const visible = computed(() => hovered.value || pinned.value);

onClickOutside(container, () => {
    hovered.value = false;
    pinned.value = false;
});

watch(() => props.error, () => { pinned.value = false; });
</script>
