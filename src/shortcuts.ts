import { computed, Ref } from "vue";
import { useEventListener } from "@vueuse/core";

import { useNavigation } from "@/navigation";
import { playerControls } from "@/player-controls";
import { usePreferencesStore } from "@/stores/preferences";

export interface Shortcut {
	// As in KeyboardEvent.key
	key: string,
	keyLabel?: string,
	label: string,
	// Short enough for the bar at the bottom of the screen
	hint?: string,
	action: () => void,
}

// Elements that already do something when keys are pressed. Typing in the tree of files finds a file.
const usesTyping = "input, textarea, select, [contenteditable], [aria-haspopup=listbox], [role=listbox]:not([aria-multiselectable]), [role=menu], [role=tree], dialog";
const usesSpace = "button, a[href], summary, [role=button], [role=switch], [role=link]";

/** Single key shortcuts of the terminal themes. These can be turned off, as they get in the way of speech input. */
export function useShortcuts(showHelp: Ref<boolean>) {
	const navigation = useNavigation();
	const preferences = usePreferencesStore();

	const shortcuts = computed((): Shortcut[] => [
		{ key: " ", keyLabel: "Space", label: "Play or pause", hint: "Play", action: () => playerControls.value?.togglePlayback() },
		{ key: "[", label: "Previous song", hint: "Prev", action: () => playerControls.value?.previous() },
		{ key: "]", label: "Next song", hint: "Next", action: () => playerControls.value?.next() },
		{ key: "m", label: "Mute or unmute", hint: "Mute", action: () => playerControls.value?.toggleMute() },
		{ key: "/", label: "Search", hint: "Search", action: () => navigation.value.find(i => i.testID == "search")?.action() },
		...navigation.value.map((item, index) => ({ key: `${index + 1}`, label: `Go to ${item.label}`, action: item.action })),
		{ key: "?", label: "Show or hide this list", hint: "Help", action: () => showHelp.value = !showHelp.value },
	]);

	const isEnabled = computed(() => preferences.isTerminal && preferences.singleKeyShortcuts);

	useEventListener(window, "keydown", (event: KeyboardEvent) => {
		if (!isEnabled.value || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
			return;
		}
		const target = event.target instanceof HTMLElement ? event.target : undefined;
		// Most pages start in a text field, which has to be left before other keys do anything
		if (event.key == "Escape" && target?.matches("input, textarea")) {
			target.blur();
			return;
		}
		if (target?.closest(usesTyping) || (event.key == " " && target?.closest(usesSpace))) {
			return;
		}
		const shortcut = shortcuts.value.find(s => s.key == event.key.toLowerCase());
		if (shortcut && !(event.repeat && event.key != "]" && event.key != "[")) {
			event.preventDefault();
			shortcut.action();
		}
	});

	return { shortcuts, isEnabled };
}
