<template>
    <div class="flex gap-2">
        <button type="button" v-for="item of items" :key="item.icon" @click="onItemClicked(item)" :disabled="item.disabled"
            :aria-label="iconLabels[item.icon] || item.icon" :title="iconLabels[item.icon]" :aria-pressed="isSelected(item)">
            <div class="term-choice flex flex-1 p-1.5 touch:p-2.5 items-center justify-center rounded-md font-semibold"
                :class="itemClass(item)">
                <span v-if="preferences.isTerminal" v-text="iconLabels[item.icon] || item.icon" class="px-1 text-sm" />
                <Icon v-else :name="item.icon" />
            </div>
        </button>
    </div>
</template>

<script setup lang="ts">
import { usePreferencesStore } from "@/stores/preferences";
import Icon from "@/components/basic/Icon.vue";
export type SwitchItem = {
    icon: string,
    value: any,
    disabled?: boolean,
};

const iconLabels: { [icon: string]: string } = {
    apps: "Grid",
    compress: "Compact",
    text_fields: "Names",
    timeline: "Timeline",
    view_list: "List",
};

const preferences = usePreferencesStore();

defineProps<{ items: SwitchItem[] }>();

const model = defineModel<any>({ required: true });

function isSelected(item: SwitchItem) {
    return item.value == model.value;
}

function itemClass(item: SwitchItem) {
    if (item.disabled) {
        return;
    }

    return [
        item.disabled ? "cursor-not-allowed opacity-25" : "cursor-pointer",
        isSelected(item) ? "bg-accent-600 dark:bg-accent-700 text-ls-0 ring-0 hover:bg-accent-500 dark:hover:bg-accent-600" : "bg-ls-0 dark:bg-ds-700 text-ls-900 dark:text-ds-0 ring-1 ring-ls-300 dark:ring-0 hover:bg-ls-50 dark:hover:bg-ds-600",
    ];
}

function onItemClicked(item: SwitchItem) {
    model.value = item.value;
}
</script>
