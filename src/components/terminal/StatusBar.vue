<template>
    <div data-pw="status-bar" class="shrink-0 flex items-center gap-1 px-2 pb-1 text-xs whitespace-nowrap overflow-hidden">
        <button v-for="shortcut of hints" :key="shortcut.key" type="button" @click="shortcut.action" :title="shortcut.label"
            :aria-label="shortcut.label" class="flex items-center gap-1.5 px-1 py-0.5 text-ls-600 dark:text-ds-300">
            <kbd class="term-key" v-text="shortcut.keyLabel || shortcut.key" />
            <span v-text="shortcut.hint" />
        </button>
        <div class="grow" />
        <span v-if="isTyping && hints.length" class="mr-3 flex items-center gap-1.5 text-ls-600 dark:text-ds-300" data-pw="typing-hint">
            <kbd class="term-key">Esc</kbd> Leave text field to use these keys
        </span>
        <Listeners />
        <ShortcutHelp v-model="showHelp" :shortcuts="shortcuts" />
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useActiveElement } from "@vueuse/core";

import Listeners from "@/components/terminal/Listeners.vue";
import ShortcutHelp from "@/components/terminal/ShortcutHelp.vue";
import { useShortcuts } from "@/shortcuts";

const showHelp = ref(false);
const { shortcuts, isEnabled } = useShortcuts(showHelp);
const activeElement = useActiveElement();
const isTyping = computed(() => !!activeElement.value?.matches("input, textarea"));
const hints = computed(() => isEnabled.value ? shortcuts.value.filter(s => s.hint) : []);
</script>
