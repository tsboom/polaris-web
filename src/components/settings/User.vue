<template>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 py-2" data-pw="user">
        <div class="grow basis-24 min-w-0 flex gap-2 items-center">
            <Icon name="face" class="shrink-0 text-ls-500 dark:text-ds-400" />
            <div v-text="label" :title="label" class="truncate text-sm font-medium text-ls-600 dark:text-ds-300" />
        </div>

        <Toggle v-model="isAdmin" label="Admin" :disabled="isSelf" title="Grants access to all settings" />

        <div class="flex gap-2">
            <Button :label="isMobile ? undefined : 'Password'" icon="key" severity="secondary"
                :title="`Change password of ${user.name}`" class="touch:min-w-11" data-pw="change-password" :aria-expanded="editingPassword" @click="editingPassword ? cancelPasswordChange() : editingPassword = true" />
            <Button :label="isMobile ? undefined : 'Delete'" icon="delete" severity="danger"
                :title="`Delete ${user.name}`" class="touch:min-w-11" data-pw="delete-user" @click="users.deleteUser(user.name)" :disabled="isSelf" />
        </div>

        <form v-if="editingPassword" @submit.prevent="confirmPasswordChange" @keydown.esc.stop="cancelPasswordChange" class="basis-full flex items-end gap-2">
            <InputText v-model="newPassword" id="new-password" label="New Password" icon="key" autofocus password class="grow min-w-0" />
            <Button label="Apply" type="submit" icon="check" size="lg" :disabled="!newPassword.length" />
            <Button label="Cancel" severity="secondary" size="lg" @click="cancelPasswordChange" />
        </form>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, ref } from 'vue';

import { User } from '@/api/dto';
import { getDisplayName } from "@/site-name";
import Button from "@/components/basic/Button.vue";
import InputText from "@/components/basic/InputText.vue";
import Toggle from "@/components/basic/Toggle.vue";
import { useMobileLayout } from '@/layout';
import { useUserStore } from '@/stores/user';
import { useUsersStore } from '@/stores/users';

const isMobile = useMobileLayout();
const currentUser = useUserStore();
const users = useUsersStore();

const props = defineProps<{
    user: User,
}>();

const label = computed(() => {
    const displayName = getDisplayName(props.user.name);
    return displayName == props.user.name ? displayName : `${displayName} (signs in as ${props.user.name})`;
});

const isSelf = computed(() => props.user.name == currentUser.name);

const isAdmin = computed({
    get: () => props.user.is_admin,
    set: (value) => users.update(props.user.name, { new_is_admin: value }),
});

const newPassword = ref("");
const editingPassword = ref(false);

function cancelPasswordChange() {
    editingPassword.value = false;
    newPassword.value = "";
}

async function confirmPasswordChange() {
    await users.update(props.user.name, {
        new_password: newPassword.value,
    });
    editingPassword.value = false;
    newPassword.value = "";
}
</script>
