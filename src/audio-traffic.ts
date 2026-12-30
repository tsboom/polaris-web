import { shallowRef } from "vue";

// Seconds of the current song that are downloaded but not played yet
const LOW = 4;
const HIGH = 8;

// Set while the current song is about to run out of data. Everything else that uses the network should wait.
export const isAudioStarved = shallowRef(false);

export function updateAudioTraffic(secondsAhead: number, isComplete: boolean) {
	if (isComplete || secondsAhead >= HIGH) {
		isAudioStarved.value = false;
	} else if (secondsAhead < LOW) {
		isAudioStarved.value = true;
	}
}

export function getSecondsAhead({ buffered, currentTime }: HTMLAudioElement): number {
	for (let i = 0; i < buffered.length; i++) {
		// Browsers can leave a tiny gap before the first range
		if (buffered.start(i) <= currentTime + 0.1 && currentTime <= buffered.end(i)) {
			return buffered.end(i) - currentTime;
		}
	}
	return 0;
}
