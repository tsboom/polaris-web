<template>
    <div ref="icon" v-on-click-outside="hide" @mouseenter="!isTouch && show()" @mouseleave="!isTouch && hide()"
        @click="onClick" data-pw="song-comment" role="img"
        :aria-label="`Comment: ${comment}`" class="h-6 items-center justify-center text-amber-500 dark:text-amber-400"
        :class="[inline ? 'inline-flex align-top w-5 -ml-6 mr-1' : 'flex', { 'song-comment-small': small }]">
        <Icon name="sticky_note_2" class="!leading-none" :class="small ? '!text-sm' : '!text-lg'" />
        <Teleport to="body" v-if="position">
            <!-- The comment itself is on the icon's label -->
            <div ref="popup" data-pw="comment-popup" aria-hidden="true" :style="position" class="fixed z-[200] pointer-events-none
                w-max max-w-[min(20rem,80vw)] max-h-[45vh] overflow-hidden p-3 rounded-md rounded-bl-none
                whitespace-pre-line [overflow-wrap:anywhere] text-sm
                shadow-lg bg-amber-100 text-amber-950 ring-1 ring-amber-300" v-text="comment" />
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { CSSProperties, nextTick, ref, useTemplateRef, watch } from 'vue';
import { vOnClickOutside } from '@vueuse/components';

import { useTouch } from '@/layout';

const props = defineProps<{
    comment: string,
    // Placed in the padding (pr-8) of the text before it, so that it never ends up alone on a new line
    inline?: boolean,
    // For lines of small text
    small?: boolean,
}>();

const icon = useTemplateRef("icon");
const popup = useTemplateRef("popup");
const position = ref<CSSProperties>();

watch(() => props.comment, () => position.value = undefined);

const isTouch = useTouch();

function onClick(event: MouseEvent) {
    if (isTouch.value) {
        // Leave the song itself alone
        event.stopPropagation();
        position.value ? hide() : show();
    }
}

function hide() {
    position.value = undefined;
}

// Opens to the right, and up or down depending on which side of the window has more space
async function show() {
    if (!icon.value) {
        return;
    }
    const { left, top, bottom } = icon.value.getBoundingClientRect();
    const gap = 4;
    const vertical = bottom > window.innerHeight / 2
        ? { bottom: `${window.innerHeight - top + gap}px` }
        : { top: `${bottom + gap}px` };
    position.value = { left: `${left}px`, ...vertical };

    // Moves left only as far as needed to stay inside the window
    await nextTick();
    if (!popup.value || !position.value) {
        return;
    }
    const margin = 8;
    const maxLeft = document.documentElement.clientWidth - popup.value.offsetWidth - margin;
    if (left > maxLeft) {
        position.value = { left: `${Math.max(margin, maxLeft)}px`, ...vertical };
    }
}
</script>
