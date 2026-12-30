<template>
    <!-- The browser keeps the focus inside of the dialog, and closes it with Escape -->
    <dialog ref="dialog" @close="open = false" @click.self="open = false" @keydown="onKeyDown" aria-labelledby="shortcuts-title" data-pw="shortcut-help"
        class="m-auto p-0 border border-ls-300 dark:border-ds-700 bg-ls-0 dark:bg-ds-900 text-ls-800 dark:text-ds-200">
        <div class="p-6 flex flex-col gap-4 text-sm whitespace-normal">
            <h2 id="shortcuts-title" class="text-base font-semibold term-title">Keyboard shortcuts</h2>
            <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 items-center">
                <template v-for="shortcut of shortcuts" :key="shortcut.key">
                    <dt><kbd class="term-key" v-text="shortcut.keyLabel || shortcut.key" /></dt>
                    <dd v-text="shortcut.label" />
                </template>
                <dt><kbd class="term-key">Esc</kbd></dt>
                <dd>Leave a text field, so that these keys work</dd>
                <dt><kbd class="term-key">Tab</kbd></dt>
                <dd>Move between buttons and lists</dd>
                <dt><kbd class="term-key">Arrows</kbd></dt>
                <dd>Move within a list, the volume or the song</dd>
                <dt><kbd class="term-key">Enter</kbd></dt>
                <dd>Play the selected songs</dd>
            </dl>
            <p class="max-w-prose text-ls-500 dark:text-ds-400">Single-key shortcuts can be turned off in Settings.</p>
            <Button label="Close" severity="secondary" class="self-end" @click="open = false" />
        </div>
    </dialog>
</template>

<script setup lang="ts">
import { useTemplateRef, watch } from "vue";

import Button from "@/components/basic/Button.vue";
import { Shortcut } from "@/shortcuts";

defineProps<{ shortcuts: Shortcut[] }>();
const open = defineModel<boolean>({ required: true });
const dialog = useTemplateRef("dialog");

watch(open, isOpen => isOpen ? dialog.value?.showModal() : dialog.value?.close());

function onKeyDown(event: KeyboardEvent) {
    if (event.key == "?") {
        event.preventDefault();
        event.stopPropagation();
        open.value = false;
    }
}
</script>
