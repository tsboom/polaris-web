<template>
    <div class="-mx-4 px-4 py-3 grid grid-cols-3 gap-4">
        <div v-text="label" class="min-w-0 [overflow-wrap:anywhere] font-medium text-sm text-ls-900 dark:text-ds-0" />
        <div class="col-span-2 min-w-0 [overflow-wrap:anywhere] whitespace-pre-line text-sm leading-6 text-ls-700 dark:text-ds-400">
            <div v-if="isLong" class="flex flex-col items-start gap-2">
                <div v-text="fullText" data-pw="long-value" class="w-full" :class="isExpanded
                    ? 'max-h-96 overflow-y-auto rounded-md p-3 font-mono text-xs leading-5 bg-ls-100 dark:bg-ds-900'
                    : 'line-clamp-2'" />
                <button type="button" @click="isExpanded = !isExpanded" :aria-expanded="isExpanded"
                    data-pw="toggle-long-value" class="inline-flex items-center gap-1 rounded-sm
                        font-medium text-accent-600 dark:text-accent-500 hover:underline
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600">
                    <Icon :name="isExpanded ? 'expand_less' : 'expand_more'" class="!text-base !leading-none" />
                    {{ isExpanded ? "Show less" : `Show all (${fullText.length.toLocaleString()} characters)` }}
                </button>
            </div>
            <slot v-else :values="values">
                <span v-for="(value, index) in values">
                    <span v-text="value.text" @click="onValueClicked(value)" :class="[
                        value.link ? 'cursor-pointer underline text-accent-600 dark:text-accent-700' : '',
                    ]" />
                    <span v-if="index < values.length - 1">,&nbsp;</span>
                </span>
            </slot>
        </div>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

export interface FieldValue {
    text: string,
    link?: string,
};

const props = defineProps<{
    label: string,
    values: FieldValue[],
}>();

// Some software stores large blobs of data in tags (eg. TRAKTOR4)
const MAX_LENGTH = 400;
const MAX_LINES = 8;
const isExpanded = ref(false);
const fullText = computed(() => props.values.map(v => v.text).join(", "));
const isLong = computed(() =>
    props.values.every(v => !v.link)
    && (fullText.value.length > MAX_LENGTH || fullText.value.split("\n").length > MAX_LINES)
);

function onValueClicked(value: FieldValue) {
    if (value.link) {
        router.push(value.link);
    }
}
</script>
