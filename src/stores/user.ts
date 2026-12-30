import { defineStore, acceptHMRUpdate } from "pinia";
import { computed, Ref, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { StorageSerializers, useLocalStorage } from "@vueuse/core";

import { getAccount, login as doLogin, putDisplayName, putPassword } from "@/api/endpoints";

interface CurrentUser {
	name: string,
	authToken: string,
	isAdmin: boolean,
}

export const useUserStore = defineStore("user", () => {
	const user: Ref<CurrentUser | null> = useLocalStorage("current_user", null, { serializer: StorageSerializers.object });

	const name = computed(() => user.value?.name);
	const authToken = computed(() => user.value?.authToken);
	const isAdmin = computed(() => user.value?.isAdmin === true);
	const isLoggedIn = computed(() => authToken.value !== undefined);

	const router = useRouter();
	watch(isLoggedIn, () => { router.push("/").catch(_ => { }); });

	async function login(username: string, password: string): Promise<void> {
		const authorization = await doLogin(username, password);
		user.value = {
			name: username,
			authToken: authorization.token,
			isAdmin: authorization.is_admin,
		};
	}

	// Undefined until `fetchAccount` succeeds, which it doesn't with servers that lack this feature
	const displayName: Ref<string | undefined> = ref();
	const canEditAccount = computed(() => displayName.value !== undefined);
	watch(name, () => displayName.value = undefined, { flush: "sync" });

	async function fetchAccount() {
		displayName.value = (await getAccount()).display_name || "";
	}

	async function setDisplayName(newName: string) {
		await putDisplayName(newName);
		await fetchAccount();
	}

	async function changePassword(currentPassword: string, newPassword: string) {
		const authorization = await putPassword(currentPassword, newPassword);
		if (user.value) {
			user.value = { ...user.value, authToken: authorization.token };
		}
	}

	function logout() {
		user.value = null;
	}

	return {
		authToken,
		canEditAccount,
		displayName,
		isAdmin,
		isLoggedIn,
		name,
		changePassword,
		fetchAccount,
		login,
		logout,
		setDisplayName,
	};
});

if (import.meta.hot) {
	import.meta.hot.accept(acceptHMRUpdate(useUserStore, import.meta.hot));
}
