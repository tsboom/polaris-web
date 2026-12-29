<template>
    <!-- Sits in the empty space above page content -->
    <Button icon="arrow_back" severity="tertiary" size="lg" title="Back" aria-label="Back" data-pw="back"
        @click="goBack" class="absolute -top-12 -left-3" />
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

import Button from '@/components/basic/Button.vue';

const props = defineProps<{
    // Where to go when there is no previous page, such as after following a link from outside Polaris
    fallback: string,
}>();

const router = useRouter();

function goBack() {
    // Set by vue-router when there is a previous page within Polaris
    if (history.state?.back) {
        router.back();
    } else {
        router.push(props.fallback);
    }
}
</script>
