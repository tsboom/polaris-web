import { shallowRef } from "vue";

export interface PlayerControls {
	togglePlayback: () => void,
	previous: () => void,
	next: () => void,
	toggleMute: () => void,
}

// Set by the player, for parts of the page that are away from its buttons
export const playerControls = shallowRef<PlayerControls>();
export const isPlaying = shallowRef(false);
