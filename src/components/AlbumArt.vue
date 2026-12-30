<template>
    <!-- Clicks and drags land on this element, whether or not the image has loaded -->
    <div :data-pw="url ? 'album-art' : undefined" class="relative w-full h-full overflow-hidden"
        :class="[rounding, { 'aspect-square': status != 'loaded' }]">
        <!-- A smaller version, until the real one is there -->
        <img v-if="previewURL && status == 'loading'" :src="previewURL" alt="" data-pw="cover-preview"
            class="absolute inset-0 w-full h-full object-cover" :class="{ 'opacity-0': !isPreviewLoaded }"
            @load="isPreviewLoaded = true" />
        <img v-if="requestedURL && status != 'error'" ref="image" :key="requestedURL" :src="requestedURL" alt=""
            class="w-full h-full object-cover" :class="{ 'opacity-0': status != 'loaded' }" @load="onLoad"
            @error="status = 'error'" />
        <div v-if="status != 'loaded' && !(status == 'loading' && isPreviewLoaded)" class="absolute inset-0 flex items-center justify-center
            bg-ls-200 text-ls-400 dark:bg-ds-950/30" :class="status == 'error' ? 'dark:text-ds-700' : 'dark:text-ds-600'">
            <MissingImage icon="image_not_supported" v-if="status == 'error'" />
            <Spinner v-else />
        </div>
    </div>
</template>

<script lang="ts">
// Images loaded since the page was opened. The browser still has these, so they can be displayed right away.
const loadedURLs = new Set<string>();
</script>

<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef, watch } from "vue";

import { isAudioStarved } from "@/audio-traffic";
import Spinner from "@/components/basic/Spinner.vue"
import MissingImage from "@/components/terminal/MissingImage.vue";

// Images that are scrolled past faster than this are never requested
const REQUEST_DELAY = 50;
const MAX_STARVED_DELAY = 10 * 1000;

const { rounding = "rounded-md", ...props } = defineProps<{
    url: string | undefined,
    preview?: string,
    rounding?: string,
}>();

const image = useTemplateRef("image");
const requestedURL = ref<string>();
const previewURL = ref<string>();
const isPreviewLoaded = ref(false);
const status = ref<"loading" | "loaded" | "error">("loading");
let timer: ReturnType<typeof setTimeout> | undefined;

// Browsers keep downloading images after they are removed from the page, which holds up the ones on screen
function cancel() {
    clearTimeout(timer);
    if (image.value && status.value == "loading") {
        image.value.removeAttribute("src");
    }
}

watch(() => props.url, url => {
    cancel();
    requestedURL.value = undefined;
    previewURL.value = undefined;
    isPreviewLoaded.value = false;
    status.value = url ? "loading" : "error";
    if (!url) {
        return;
    }
    if (loadedURLs.has(url)) {
        requestedURL.value = url;
    } else {
        timer = setTimeout(() => {
            previewURL.value = props.preview;
            if (props.preview && isAudioStarved.value) {
                // The smaller version will do while the current song needs the network
                timer = setTimeout(() => requestedURL.value = url, MAX_STARVED_DELAY);
            } else {
                requestedURL.value = url;
            }
        }, REQUEST_DELAY);
    }
}, { immediate: true });

watch(isAudioStarved, isStarved => {
    if (!isStarved && previewURL.value && !requestedURL.value) {
        clearTimeout(timer);
        requestedURL.value = props.url;
    }
});

onBeforeUnmount(cancel);

function onLoad() {
    status.value = "loaded";
    if (requestedURL.value) {
        loadedURLs.add(requestedURL.value);
    }
}
</script>
