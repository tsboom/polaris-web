<template>
    <div class="aspect-square overflow-hidden rounded-md flex items-center justify-center bg-ls-200 dark:bg-ds-950/30">
        <!-- Photos are more likely to have faces near the top -->
        <img v-if="imageURL" :key="imageURL" :src="imageURL" :alt="name" draggable="false" referrerpolicy="no-referrer"
            @error="numFailed += 1" class="w-full h-full object-cover object-[50%_25%]" />
        <Spinner v-else-if="!imageUrls" class="text-ls-400 dark:text-ds-600" />
        <MissingImage icon="person" v-else class="!text-5xl text-ls-400 dark:text-ds-700" />
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import Spinner from '@/components/basic/Spinner.vue';
import MissingImage from '@/components/terminal/MissingImage.vue';

const props = defineProps<{
    name: string,
    // Images to try, in order of preference. Undefined while loading.
    imageUrls?: string[],
}>();

const numFailed = ref(0);
watch(() => props.imageUrls, () => numFailed.value = 0);

const imageURL = computed(() => props.imageUrls?.[numFailed.value]);
</script>
