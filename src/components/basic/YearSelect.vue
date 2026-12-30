<!-- Uses the list of the browser, which phones show as large rows or a wheel -->
<template>
    <select v-model="year" class="h-10 min-w-0 py-0 pl-2 pr-7 rounded-md border-0 shadow-sm text-sm touch:text-base cursor-pointer
        bg-ls-0 dark:bg-ds-900 bg-[position:right_0.25rem_center] ring-1 ring-inset ring-ls-300 dark:ring-white/10
        focus:ring-2 focus:ring-inset focus:ring-accent-600" :class="year ? 'text-ls-900 dark:text-ds-0' : 'text-ls-500 dark:text-ds-400'">
        <option value="">Any</option>
        <option v-for="y of years" :key="y" :value="y" v-text="y" />
    </select>
</template>

<script setup lang="ts">
import { getYears } from "@/filters";

const year = defineModel<string>({ required: true });
const years = getYears();
</script>
