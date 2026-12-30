<template>
	<div class="grow overflow-y-auto -mx-4 px-4 flex flex-col gap-4 lg:gap-8" data-pw="account-settings">
		<Section>
			<form @submit.prevent="saveName">
				<SectionTitle label="Display Name" />
				<InputText v-model="displayName" id="display-name" label="Display name" icon="face" :placeholder="user.name"
					autocomplete="nickname" :error="!!nameError" />
				<p class="mt-4 text-sm text-ls-600 dark:text-ds-400">
					Other people see this name in playlists and next to what you're playing. You still sign in as
					{{ user.name }}. Leave it empty to show that instead.
				</p>
				<p v-if="nameError" role="alert" class="mt-2 text-sm text-red-600 dark:text-red-500" v-text="nameError" />
				<div class="mt-4 flex items-center justify-end gap-4">
					<span v-if="isNameSaved" role="status" class="text-sm text-ls-600 dark:text-ds-400">Saved</span>
					<Button type="submit" label="Save Name" icon="check" size="lg" data-pw="save-name"
						:disabled="!isNameChanged || isSavingName" />
				</div>
			</form>
		</Section>

		<Section>
			<form @submit.prevent="savePassword">
				<SectionTitle label="Password" />
				<!-- Tells password managers which account this is about -->
				<input type="text" :value="user.name" autocomplete="username" readonly hidden />
				<div class="flex flex-col gap-4">
					<InputText v-model="currentPassword" id="current-password" label="Current password" icon="key" password
						autocomplete="current-password" />
					<InputText v-model="newPassword" id="new-password" label="New password" icon="key" password
						autocomplete="new-password" aria-describedby="password-rules" />
					<ul id="password-rules" class="text-sm flex flex-col gap-1" data-pw="password-rules">
						<li v-for="rule of rules" :key="rule.label" class="flex items-start gap-2"
							:class="rule.isMet ? 'text-accent-700 dark:text-accent-400' : 'text-ls-600 dark:text-ds-400'">
							<Icon :name="rule.isMet ? 'check_circle' : 'radio_button_unchecked'" real class="!text-base shrink-0" />
							<span>{{ rule.label }}<span class="sr-only">{{ rule.isMet ? " (done)" : " (missing)" }}</span></span>
						</li>
					</ul>
					<InputText v-model="confirmedPassword" id="confirm-password" label="New password again" icon="key" password
						autocomplete="new-password" :error="isMismatch" />
				</div>
				<p v-if="isMismatch" class="mt-2 text-sm text-red-600 dark:text-red-500">The new passwords do not match.</p>
				<p v-if="passwordError" role="alert" class="mt-2 text-sm text-red-600 dark:text-red-500" v-text="passwordError" />
				<p class="mt-4 text-sm text-ls-600 dark:text-ds-400">
					Your other devices and browsers will be signed out.
				</p>
				<div class="mt-4 flex items-center justify-end gap-4">
					<span v-if="isPasswordSaved" role="status" class="text-sm text-ls-600 dark:text-ds-400">Password changed</span>
					<Button type="submit" label="Change Password" icon="check" size="lg" data-pw="save-password"
						:disabled="!canSavePassword || isSavingPassword" />
				</div>
			</form>
		</Section>
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";

import Button from "@/components/basic/Button.vue";
import Icon from "@/components/basic/Icon.vue";
import InputText from "@/components/basic/InputText.vue";
import Section from "@/components/basic/Section.vue";
import SectionTitle from "@/components/basic/SectionTitle.vue";
import { checkPassword } from "@/password";
import { useUserStore } from "@/stores/user";

const user = useUserStore();

const displayName = ref("");
const nameError = ref("");
const isSavingName = ref(false);
const isNameSaved = ref(false);
const isNameChanged = computed(() => user.canEditAccount && displayName.value.trim() != user.displayName);
watch(() => user.displayName, name => displayName.value = name || "", { immediate: true });
watch(displayName, () => {
	nameError.value = "";
	isNameSaved.value = false;
}, { flush: "sync" });

async function saveName() {
	if (!isNameChanged.value || isSavingName.value) {
		return;
	}
	isSavingName.value = true;
	try {
		await user.setDisplayName(displayName.value.trim());
		displayName.value = user.displayName || "";
		isNameSaved.value = true;
	} catch (e) {
		const status = e instanceof Response ? e.status : undefined;
		nameError.value = status == 409 ? "Someone else already uses this name."
			: status == 400 ? "Please choose a name of at most 40 characters."
				: "Your name could not be saved. Please try again.";
	}
	isSavingName.value = false;
}

const currentPassword = ref("");
const newPassword = ref("");
const confirmedPassword = ref("");
const passwordError = ref("");
const isSavingPassword = ref(false);
const isPasswordSaved = ref(false);
const rules = computed(() => checkPassword(newPassword.value, user.name || ""));
const isMismatch = computed(() => !!confirmedPassword.value && !newPassword.value.startsWith(confirmedPassword.value));
const canSavePassword = computed(() => user.canEditAccount && !!currentPassword.value && rules.value.every(r => r.isMet)
	&& newPassword.value == confirmedPassword.value);
watch([currentPassword, newPassword, confirmedPassword], values => {
	passwordError.value = "";
	if (values.some(v => v)) {
		isPasswordSaved.value = false;
	}
}, { flush: "sync" });

async function savePassword() {
	if (!canSavePassword.value || isSavingPassword.value) {
		return;
	}
	isSavingPassword.value = true;
	try {
		await user.changePassword(currentPassword.value, newPassword.value);
		currentPassword.value = newPassword.value = confirmedPassword.value = "";
		isPasswordSaved.value = true;
	} catch (e) {
		const status = e instanceof Response ? e.status : undefined;
		passwordError.value = status == 403 ? "Your current password is not correct."
			: status == 400 ? "This password is too easy to guess."
				: "Your password could not be changed. Please try again.";
	}
	isSavingPassword.value = false;
}
</script>
