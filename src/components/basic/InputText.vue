<template>
    <div>
        <label v-if="label" :for="id" class="block text-sm font-medium leading-6 text-ls-900 dark:text-ds-0">
            {{ props.label }}
        </label>
        <div :class="{ 'mt-2': label }" class="relative rounded-md shadow-sm">
            <div v-if="icon" class="pointer-events-none absolute inset-y-0 left-3 flex items-center">
                <Icon :name="icon" real :class="compact && model ? 'text-accent-600 dark:text-accent-500' : 'text-ls-400'" />
            </div>
            <input ref="input" v-focus="autofocus && !isTouch" v-model="model" :id="id" :type="password ? 'password' : 'text'"
                :placeholder="placeholder" :aria-label="label ? undefined : labelText || placeholder" :list="suggestions?.length ? listId : undefined"
                :inputmode="numeric ? 'numeric' : undefined" :maxlength="numeric ? 4 : undefined" :aria-invalid="error || undefined" :autocomplete="autocomplete" :autocapitalize="autocomplete ? 'none' : undefined" :autofocus="autofocus && !isTouch" :required="required"
                :class="[inputClass, compact ? 'pr-0 placeholder:!text-transparent' : numeric || (clearable && !model) ? 'pr-2' : 'pr-8']" class="w-full rounded-md border-0 py-2 shadow-sm text-sm touch:text-base leading-6 touch:leading-6
                ring-1 ring-inset focus:ring-2 focus:ring-inset 
                dark:bg-white/5
                text-ls-900 dark:text-ds-0
                placeholder:text-ls-400 dark:placeholder:text-ls-400 
                ring-ls-300 dark:ring-white/10 focus:ring-accent-600 dark:focus:ring-accent-600" />
            <datalist v-if="suggestions?.length" :id="listId">
                <option v-for="suggestion of suggestions" :key="suggestion" :value="suggestion" />
            </datalist>
            <button type="button" v-if="clearable && model && !compact" @click="clear" aria-label="Clear"
                class="absolute cursor-pointer inset-y-0 right-2 flex items-center text-ls-400 hover:text-ls-700 dark:text-ds-400 dark:hover:text-ds-200">
                <Icon name="close" real />
            </button>
            <div v-if="error" class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                <Icon name="error" class="text-red-500" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, useId, useTemplateRef } from 'vue';

import { useTouch } from '@/layout';

const input = useTemplateRef("input");
const listId = useId();

// Focusing brings up the on-screen keyboard, which hides half of the page
const isTouch = useTouch();

const vFocus = {
    mounted: (el: HTMLElement, binding: { value: any }) => {
        if (binding.value) {
            el.focus();
        }
    }
};

const props = defineProps<{
    id: string,
    label?: string,
    icon?: string,
    placeholder?: string,
    autocomplete?: string,
    autofocus?: boolean,
    password?: boolean,
    required?: boolean,
    clearable?: boolean,
    error?: boolean,
    // For screen readers, when there is no visible label
    labelText?: string,
    numeric?: boolean,
    // Too narrow for more than the icon
    compact?: boolean,
    suggestions?: string[],
}>();

const model = defineModel<string>({ required: true });

function clear() {
    model.value = "";
    input.value?.focus();
}

const inputClass = computed(() => {
    return [
        props.error ?
            `text-red-600 dark:text-red-100
            ring-red-200 dark:ring-red-700
            placeholder:text-red-300 dark:placeholder:text-red-300
            focus:ring-red-500 dark:focus:ring-red-500`
            : "",
        props.icon ? "pl-10" : props.numeric ? "pl-2" : ""
    ];
});
</script>
