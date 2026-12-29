<template>
    <div ref="icon" @mouseenter="show" @mouseleave="position = undefined" data-pw="song-comment" role="img"
        :aria-label="`Comment: ${comment}`" class="h-6 flex items-center justify-center text-amber-500 dark:text-amber-400">
        <span class="material-icons-round !text-lg !leading-none" v-text="'sticky_note_2'" />
        <Teleport to="body" v-if="position">
            <!-- The comment itself is on the icon's label -->
            <div data-pw="comment-popup" aria-hidden="true" :style="position" class="fixed z-[200] pointer-events-none
                w-max max-w-80 max-h-[45vh] overflow-hidden p-3 rounded-md rounded-br-none
                whitespace-pre-line [overflow-wrap:anywhere] text-sm
                shadow-lg bg-amber-100 text-amber-950 ring-1 ring-amber-300" v-text="comment" />
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import { CSSProperties, ref, useTemplateRef, watch } from 'vue';

const props = defineProps<{ comment: string }>();

const icon = useTemplateRef("icon");
const position = ref<CSSProperties>();

watch(() => props.comment, () => position.value = undefined);

// Opens towards whichever side of the window has more space
function show() {
    if (!icon.value) {
        return;
    }
    const { left, right, top, bottom } = icon.value.getBoundingClientRect();
    const gap = 4;
    position.value = {
        ...(right > window.innerWidth / 2
            ? { right: `${window.innerWidth - right}px` }
            : { left: `${left}px` }),
        ...(bottom > window.innerHeight / 2
            ? { bottom: `${window.innerHeight - top + gap}px` }
            : { top: `${bottom + gap}px` }),
    };
}
</script>
