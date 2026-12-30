<template>
    <div>
        <label v-if="label" :for="id" class="block mb-2 text-sm font-medium leading-6 text-ls-900 dark:text-ds-0"
            v-text="label" />
        <textarea ref="input" v-model="model" :id="id" :rows="rows" :placeholder="placeholder"
            :aria-label="label || placeholder" class="block w-full rounded-md border-0 py-2 shadow-sm text-sm touch:text-base leading-6 touch:leading-6
            ring-1 ring-inset focus:ring-2 focus:ring-inset
            bg-ls-0 dark:bg-white/5
            text-ls-900 dark:text-ds-0
            placeholder:text-ls-400 dark:placeholder:text-ls-400
            ring-ls-300 dark:ring-white/10 focus:ring-accent-600 dark:focus:ring-accent-600" />
    </div>
</template>

<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';

const input = useTemplateRef("input");

const { rows = 3, ...props } = defineProps<{
    id: string,
    label?: string,
    placeholder?: string,
    autofocus?: boolean,
    rows?: number,
}>();

const model = defineModel<string>({ required: true });

onMounted(() => {
    if (props.autofocus) {
        input.value?.focus();
    }
});
</script>
