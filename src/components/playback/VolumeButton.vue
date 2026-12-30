<template>
    <!-- One button that opens the slider, for small screens -->
    <div ref="root" class="relative flex" @keydown.esc.stop="isOpen = false">
        <button type="button" @click="isOpen = !isOpen" :aria-expanded="isOpen" aria-label="Volume" title="Volume" data-pw="volume-button"
            class="size-11 flex items-center justify-center" :class="isOpen ? 'text-accent-600 dark:text-accent-400' : 'text-ls-900 dark:text-ds-200'">
            <Icon :name="icon" real />
        </button>
        <div v-if="isOpen" data-pw="volume-popup" class="absolute z-20 right-0 bottom-full mb-1 pl-1 pr-5 h-12 flex items-center gap-2 rounded-md shadow-lg
            border border-ls-300 dark:border-ds-700 bg-ls-0 dark:bg-ds-800">
            <button type="button" @click="emit('toggleMute')" :aria-label="volume == 0 ? 'Unmute' : 'Mute'" :title="volume == 0 ? 'Unmute' : 'Mute'" data-pw="mute"
                class="size-11 flex items-center justify-center text-ls-900 dark:text-ds-200">
                <Icon :name="volume == 0 ? 'volume_off' : 'volume_up'" real />
            </button>
            <Slider class="w-36" aria-label="Volume" v-model="volume" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { onClickOutside } from "@vueuse/core";

import Icon from "@/components/basic/Icon.vue";
import Slider from "@/components/basic/Slider.vue";

const volume = defineModel<number>({ required: true });
const emit = defineEmits<{ "toggleMute": [] }>();

const isOpen = ref(false);
const icon = computed(() => volume.value == 0 ? "volume_off" : volume.value < 0.5 ? "volume_down" : "volume_up");

onClickOutside(useTemplateRef("root"), () => isOpen.value = false);
</script>
