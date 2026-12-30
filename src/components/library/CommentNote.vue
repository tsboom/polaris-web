<template>
    <div ref="icon" v-on-click-outside="hide" @mouseenter="!isTouch && show()" @mouseleave="!isTouch && hide()"
        @click="onClick" data-pw="song-comment" role="img"
        :aria-label="`Comment: ${comment}`" class="h-6 flex items-center justify-center text-amber-500 dark:text-amber-400">
        <Icon name="sticky_note_2" class="!text-lg !leading-none" />
        <Teleport to="body" v-if="position">
            <!-- The comment itself is on the icon's label -->
            <div data-pw="comment-popup" aria-hidden="true" :style="position" class="fixed z-[200] pointer-events-none
                w-max max-w-[min(20rem,80vw)] max-h-[45vh] overflow-hidden p-3 rounded-md rounded-br-none
                whitespace-pre-line [overflow-wrap:anywhere] text-sm
                shadow-lg bg-amber-100 text-amber-950 ring-1 ring-amber-300" v-text="comment" />
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { CSSProperties, ref, useTemplateRef, watch } from 'vue';
import { vOnClickOutside } from '@vueuse/components';

import { useTouch } from '@/layout';

const props = defineProps<{ comment: string }>();

const icon = useTemplateRef("icon");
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
