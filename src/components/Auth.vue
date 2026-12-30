<template>
	<div class="relative overflow-hidden flex flex-col items-center justify-center p-4 bg-ls-50 dark:bg-ds-800">
		<Octagons v-if="isTerminal" :columns="60" :rows="90" class="absolute inset-0 text-sm" />
		<div role="main" :data-window="isTerminal ? 'Sign in' : undefined" class="relative w-full max-w-[480px] bg-ls-0 dark:bg-ds-900 p-6 sm:p-12 rounded-lg shadow">
			<h1 v-if="isTerminal" class="sr-only" v-text="siteName" />
			<div v-if="isTerminal" v-show="room >= 580" class="mb-8 flex flex-col items-center gap-3">
				<Rabbit :moving="isMoving" :pixel-size="room >= 860 ? 3 : 2" v-if="room >= 740" />
				<SiteName class="text-4xl min-[380px]:text-5xl sm:text-6xl" />
			</div>
			<div v-else-if="hasCustomName" class="flex items-center justify-center gap-4 mb-12 short:hidden">
				<img class="h-16" src="/assets/logo_no_text.svg" alt="" />
				<h1 class="text-3xl font-semibold text-ls-900 dark:text-ds-100" v-text="siteName" />
			</div>
			<img v-else class="mx-auto h-16 mb-12 short:hidden" src="/assets/logo.svg" alt="Polaris" />
			<form name="authForm" @submit.prevent="doLogin" class="space-y-6">
				<InputText v-model="username" id="username" autocomplete="username" label="Username"
					:error="badCredentials" required autofocus />
				<InputText v-model="password" id="password" autocomplete="current-password" label="Password"
					:error="badCredentials" required password />
				<div v-if="badCredentials" data-pw="login-error" role="alert" class="text-red-600 dark:text-red-500 text-sm py-2">
					Incorrect credentials, please try again.
				</div>
				<Button label="Sign In" type="submit" size="xl" data-pw="submit-login" class="w-full"
					:disabled="!username || !password" />
			</form>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useTimeout, useWindowSize } from "@vueuse/core";

import Button from "@/components/basic/Button.vue";
import InputText from "@/components/basic/InputText.vue";
import Octagons from "@/components/terminal/Octagons.vue";
import Rabbit from "@/components/terminal/Rabbit.vue";
import SiteName from "@/components/terminal/SiteName.vue";
import { usePreferencesStore } from "@/stores/preferences";
import { hasCustomName, siteName } from "@/site-name";
import { useUserStore } from "@/stores/user";

const user = useUserStore();
const preferences = usePreferencesStore();
const isTerminal = computed(() => preferences.isTerminal);

// Anything that moves for more than five seconds would need a button to stop it
const isDone = useTimeout(4800);
const isMoving = computed(() => !isDone.value);

// The form comes first in short windows. It takes less space on phones.
const { width, height } = useWindowSize();
const room = computed(() => height.value + (width.value < 640 ? 80 : 0));

const username = ref("");
const password = ref("");
const badCredentials = ref(false);

async function doLogin(event: Event) {
	badCredentials.value = false;
	try {
		await user.login(username.value, password.value);
	} catch (e) {
		if (e instanceof Response) {
			if (e.status == 401) {
				badCredentials.value = true;
			}
		}
	}
}
</script>
