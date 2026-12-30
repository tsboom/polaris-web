<template>
    <div>
        <Octopus v-if="preferences.isTerminal && preferences.showArt" :tentacle-rows="4" class="text-[0.6875rem]" />
        <Icon v-else :name="icon" class="text-5xl text-ls-400 dark:text-ds-600" />
        <p class="mt-1 text-sm leading-6 text-ls-500 dark:text-ds-400">
            <slot />
            <span v-if="user.isAdmin && suggestion == 'collectionSettings'">Please verify<br />your
                <a @click="router.push('/settings/collection')" class="cursor-pointer text-accent-600 underline">
                    Collection settings</a>.
            </span>
        </p>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { useRouter } from "vue-router";

import Octopus from "@/components/terminal/Octopus.vue";
import { usePreferencesStore } from "@/stores/preferences";
import { useUserStore } from "@/stores/user";

export type Suggestion = "collectionSettings"

const router = useRouter();
const user = useUserStore();
const preferences = usePreferencesStore();

defineProps<{
    icon: string,
    suggestion?: Suggestion,
}>();
</script>
