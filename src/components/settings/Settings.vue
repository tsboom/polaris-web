<template>
	<div class="flex flex-col">
		<PageHeader title="Settings" wrap :caption="`Adjust color schemes and ${siteName} behavior.`">
			<template #post-title>
				<!-- Larger screens have these in the sidebar -->
				<div v-if="isMobile" class="shrink-0 flex gap-2">
					<Button label="Profile" icon="account_circle" severity="tertiary" size="sm" data-pw="profile-link"
						@click="router.push('/profile')" />
					<Button label="Sign Out" icon="logout" severity="tertiary" size="sm" data-pw="logout" @click="signOut" />
				</div>
			</template>
		</PageHeader>
		<Tabs v-model="category" :tabs="tabs" />
		<div class="grow min-h-0 flex flex-col">
			<router-view />
		</div>
	</div>
</template>

<script setup lang="ts">
import { siteName } from "@/site-name";
import { computed, ComputedRef, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import PageHeader from '@/components/basic/PageHeader.vue';
import Button from '@/components/basic/Button.vue';
import Tabs, { TabItem } from '@/components/basic/Tabs.vue';
import { usePlaybackStore } from '@/stores/playback';
import { useUserStore } from '@/stores/user';
import { useMobileLayout } from '@/layout';

type Category = "preferences" | "account" | "collection" | "users" | "ddns";

const isMobile = useMobileLayout();
const router = useRouter();
const user = useUserStore();
const playback = usePlaybackStore();

function signOut() {
	playback.setPlaying(false); // Music doesn't start by itself after signing in again
	user.logout();
}

// Older servers don't have this. The tab is there until proven otherwise, as the others would move under the mouse
// if it came later.
const hasAccount = ref(true);
onMounted(() => user.fetchAccount().catch(() => hasAccount.value = user.canEditAccount));

const tabs = computed(() => {
	let items: TabItem<Category>[] = [];
	items.push({ label: "Preferences", value: "preferences", testID: "preferences" });
	if (hasAccount.value || category.value == "account") {
		items.push({ label: "Account", value: "account", testID: "account" });
	}
	items.push({ label: "Collection", value: "collection", testID: "collection" });
	if (user.isAdmin) {
		items.push({ label: "Users", value: "users", testID: "users" });
		items.push({ label: "Dynamic DNS", value: "ddns", testID: "ddns" });
	}
	return items;
});

const category: ComputedRef<Category> = computed({
	get: () => {
		const path = router.currentRoute.value.path;
		if (path.endsWith("/account")) {
			return "account"
		} else if (path.endsWith("/collection")) {
			return "collection"
		} else if (path.endsWith("/users")) {
			return "users"
		} else if (path.endsWith("/ddns")) {
			return "ddns"
		} else {
			return "preferences";
		}
	},
	set: (value) => {
		switch (value) {
			case "preferences":
				router.push("/settings/preferences");
				break;
			case "account":
				router.push("/settings/account");
				break;
			case "collection":
				router.push("/settings/collection");
				break;
			case "users":
				router.push("/settings/users");
				break;
			case "ddns":
				router.push("/settings/ddns");
				break;
		}
	},
});

</script>
