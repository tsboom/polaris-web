<template>
	<div class="flex flex-col min-h-0">

		<div class="flex flex-col gap-4 grow overflow-y-auto -mx-4 px-4">
			<div v-if="users.listing?.length" class="text-sm text-ls-500 dark:text-ds-400" data-pw="users-total"
				v-text="`${users.listing.length.toLocaleString()} ${users.listing.length == 1 ? 'user' : 'users'} in total`" />

			<Section v-if="users.listing?.length" class="!py-2 lg:!px-6">
				<div class="divide-y divide-ls-200 dark:divide-ds-700">
					<User v-for="user in users.listing" :key="user.name" :user="user" />
				</div>
			</Section>

			<Button v-if="!newUser" label="Add User" icon="person_add" severity="secondary" data-pw="add-user"
				class="self-start" @click="beginCreateUser" />

			<Section v-else class="lg:!p-6">
				<form @submit.prevent="endCreateUser" class="flex flex-wrap items-end gap-4">
					<InputText v-model="newUser.name" id="username" label="Username" icon="face" autofocus class="grow basis-40"
						:error="!validNewUserName && !!newUser.name.length" />
					<InputText v-model="newUser.password" id="password" label="Password" icon="key" password class="grow basis-40" />
					<Button type="submit" label="Create User" icon="person_add" severity="primary" size="lg" data-pw="create-user"
						:disabled="!validNewUser" />
				</form>
			</Section>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, Ref, computed } from "vue";

import { NewUser } from "@/api/dto";
import Button from "@/components/basic/Button.vue";
import InputText from "@/components/basic/InputText.vue";
import Section from "@/components/basic/Section.vue";
import User from "@/components/settings/User.vue";
import { useUsersStore } from "@/stores/users";

const users = useUsersStore();

onMounted(() => {
	users.refresh();
});

const newUser: Ref<NewUser | undefined> = ref(undefined);

const validNewUserName = computed(() => {
	if (!newUser.value) {
		return false;
	}
	const newUsername = newUser.value.name;
	return newUsername.length && !users.listing?.some(u => u.name == newUsername);
});

const validNewUserPassword = computed(() => {
	if (!newUser.value) {
		return false;
	}
	return newUser.value.password.length;
});

const validNewUser = computed(() => validNewUserName.value && validNewUserPassword.value);

function beginCreateUser() {
	newUser.value = {
		name: "",
		password: "",
		admin: false,
	};
}

async function endCreateUser() {
	if (newUser.value && validNewUser.value) {
		await users.create(newUser.value);
	}
	newUser.value = undefined;
}

</script>
