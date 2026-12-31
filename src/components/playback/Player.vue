<template>
	<div data-pw="player"
		class="relative flex flex-col justify-center items-stretch min-h-0 bg-ls-0 dark:bg-ds-900 whitespace-nowrap" :class="{
			'lg:flex-row lg:items-center p-4 lg:px-8 gap-y-8': mode == 'bar',
			'has-titlebar': preferences.isTerminal && mode != 'mini',
			[preferences.isTerminal ? 'pt-[5.5rem]' : 'pt-14']: mode == 'full',
			'p-4 gap-y-6 short:grid short:grid-cols-2 short:grid-rows-2 short:gap-x-8 short:gap-y-2': mode == 'full',
		}">
		<div class="sr-only" aria-live="polite" data-pw="announcer" v-text="announcement" />
		<audio ref="htmlAudio" v-if="audioSource" v-bind:src="audioSource" @timeupdate="onTimeUpdate" @loadedmetadata="onLoadedMetadata" @error="onPlaybackError"
			@ended="onEnded" @pause="onPaused" @playing="onPlaying" @waiting="onWaiting" />
		<TitleBar v-if="mode == 'mini' && preferences.isTerminal" size="mini" @open="router.push('/now-playing')" @open-playlist="router.push('/queue')"
			:playing="!paused && !!playback.currentTrack && !error" :moving="isPlaying" :loading="buffering" :progress="holdProgress" />
		<MiniPlayer v-if="mode == 'mini'" :paused="paused" :buffering="buffering" :error="error" :progress="trackProgress" @play="play"
			@pause="pause" @next="skipNext" />
		<template v-else>
		<TitleBar v-if="preferences.isTerminal" class="absolute top-0 inset-x-0" :size="mode == 'full' ? 'full' : 'bar'" @close="closePlayer" @open-playlist="openPlaylist"
			:playing="!paused && !!playback.currentTrack && !error" :moving="isPlaying" :loading="buffering" :progress="holdProgress" />
		<div v-if="mode == 'full' && preferences.isTerminal" class="absolute z-10 top-[3.25rem] left-4 py-1.5">
			<MobileListeners />
		</div>
		<div v-if="mode == 'full' && !preferences.isTerminal" class="absolute top-2 inset-x-2 flex justify-between">
			<Button icon="expand_more" severity="tertiary" size="lg" title="Hide player" aria-label="Hide player"
				data-pw="close-player" @click="closePlayer" />
			<Button icon="queue_music" severity="tertiary" size="lg" title="Show playlist" aria-label="Show playlist"
				data-pw="open-queue" @click="router.push('/queue')" />
		</div>
		<PlayerAlbum :mini-player="isMiniPlayer" :ghost="mode == 'full' && preferences.isTerminal" class="lg:basis-80 min-w-0 min-h-0 lg:grow shrink short:row-span-2 short:h-full short:justify-center" />
		<PlayerSong :mini-player="isMiniPlayer" :seconds-played="secondsPlayed" :duration="duration"
			:progress="trackProgress" @seek="seekTo" @select="playFrom" class="lg:grow-[8] lg:basis-80 min-w-32 lg:mx-8 xl:mx-16" />
		<PlayerControls :compact="mode == 'full'" class="lg:basis-80 lg:min-w-0 lg:grow lg:shrink" v-model:volume="volume" :paused="paused"
			:buffering="buffering" :error="error" @play="play" @pause="pause" @previous="skipPrevious"
			@next="skipNext" />
		</template>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, Ref, ref, useTemplateRef, watch } from "vue";
import { useMediaQuery } from "@vueuse/core";
import { useRouter } from "vue-router";

import { makeAudioURL, makeThumbnailURL } from "@/api/endpoints";
import Button from "@/components/basic/Button.vue";
import MiniPlayer from "@/components/playback/MiniPlayer.vue";
import PlayerAlbum from "@/components/playback/PlayerAlbum.vue";
import PlayerControls from "@/components/playback/PlayerControls.vue";
import PlayerSong from "@/components/playback/PlayerSong.vue";
import MobileListeners from "@/components/terminal/MobileListeners.vue";
import TitleBar from "@/components/terminal/TitleBar.vue";
import notify from "@/notify";
import { useSongPreloader } from "@/preload";
import { detectBPM } from "@/song-tempo";
import { isMissingBPM } from "@/song-tags";
import { getSecondsAhead } from "@/audio-traffic";
import { isPlaying, playerControls } from "@/player-controls";
import { useSmoothPlayback } from "@/smooth-playback";
import { usePlaybackStore } from "@/stores/playback";
import { usePreferencesStore } from "@/stores/preferences";
import { useTimeoutPoll } from "@vueuse/core";
import { formatArtists, formatSong, formatTitle, getFileExtension, getPathTail } from "@/format";

const router = useRouter();
const playback = usePlaybackStore();
const preferences = usePreferencesStore();

const props = defineProps<{
	// Respectively: along the bottom of large screens, along the bottom of small screens, and filling small screens
	mode: "bar" | "mini" | "full",
}>();

const isMiniPlayer = useMediaQuery("(width < 64rem)");

const secondsPlayed = ref(0);
const duration = ref(1);
const paused = ref(true);
const waiting = ref(false);
let playingSince = 0;
let pendingSeek: number | null = null;
const error: Ref<string | null> = ref(null);
const htmlAudio = useTemplateRef("htmlAudio");
const { isHolding, holdProgress, holdForStart, holdForSeek, holdForRefill, release } = useSmoothPlayback(htmlAudio);
const buffering = computed(() => (waiting.value || isHolding.value) && !paused.value && !error.value);

watch([paused, buffering, error, () => playback.currentTrack], () => {
	isPlaying.value = !paused.value && !buffering.value && !error.value && !!playback.currentTrack;
}, { immediate: true });

// Read out loud by screen readers when the song changes
const announcement = computed(() => {
	const song = playback.currentSong;
	return song ? `Now playing ${formatTitle(song)} by ${formatArtists(song.artists || song.album_artists || ["Unknown Artist"])}` : "";
});

let volumeBeforeMute = 1;
playerControls.value = {
	togglePlayback: () => { if (playback.currentTrack && !error.value) { paused.value ? play() : pause(); } },
	previous: () => { if (playback.hasPrevious()) { skipPrevious(); } },
	next: () => { if (playback.hasNext()) { skipNext(); } },
	toggleMute: () => {
		if (volume.value > 0) {
			volumeBeforeMute = volume.value;
			volume.value = 0;
		} else {
			volume.value = volumeBeforeMute;
		}
	},
};
onUnmounted(() => {
	playerControls.value = undefined;
	isPlaying.value = false;
});

const audioURL = computed(() => playback.currentTrack ? makeAudioURL(playback.currentTrack.path) : null);
const preloader = useSongPreloader();
const audioSource: Ref<string | null> = ref(audioURL.value);
const artworkURL = computed(() => playback.currentSong?.artwork ? makeThumbnailURL(playback.currentSong.artwork, "small") : null);

const volume = computed({
	get: () => playback.volume,
	set: (value) => playback.setVolume(value),
});

useTimeoutPoll(() => {
	if (htmlAudio.value) {
		secondsPlayed.value = htmlAudio.value.currentTime;
		duration.value = getDuration(htmlAudio.value);
	}
}, 1000 / 60, { immediate: true });

const trackProgress = computed(() => {
	if (isNaN(duration.value)) {
		return 0;
	}
	if (duration.value == 0) {
		return 1;
	}
	return Math.max(0, Math.min(secondsPlayed.value / duration.value, 1));
});

let sourceKey = playback.currentTrack?.key;
watch(audioURL, url => {
	const isSameTrack = sourceKey !== undefined && playback.currentTrack?.key === sourceKey;
	sourceKey = playback.currentTrack?.key;
	if (url && isSameTrack && htmlAudio.value) {
		renewSource(url);
		return;
	}
	pendingSeek = null;
	audioSource.value = url ? preloader.take(url) : null;
	playFromStart();
}, { flush: "sync" });

watch([volume, htmlAudio], () => {
	if (htmlAudio.value) {
		htmlAudio.value.volume = Math.pow(volume.value, 3);
	}
});

onMounted(() => {
	if (playback.elapsedSeconds && playback.elapsedSeconds > 0) {
		seekTo(playback.elapsedSeconds);
	}

	if (navigator.mediaSession && navigator.mediaSession.setActionHandler) {
		navigator.mediaSession.setActionHandler("previoustrack", skipPrevious);
		navigator.mediaSession.setActionHandler("nexttrack", skipNext);
	}
});

// Addresses change when the password does, which must not interrupt the song
function renewSource(url: string) {
	const audio = htmlAudio.value!;
	if (audioSource.value?.startsWith("blob:")) {
		return; // Already downloaded
	}
	const seconds = audio.currentTime;
	const wasPlaying = !paused.value;
	audioSource.value = url;
	nextTick(() => {
		audio.currentTime = seconds;
		pendingSeek = seconds;
		if (wasPlaying) {
			audio.play().catch(() => { });
			holdForSeek();
		}
	});
}

function playFromStart() {
	nextTick(async () => {
		if (!htmlAudio.value) {
			return;
		}
		error.value = null;
		paused.value = false;
		waiting.value = false;
		playingSince = 0;
		// Not after it starts, when another part of the song may have been selected already
		htmlAudio.value.currentTime = 0;
		holdForStart();
		try {
			await htmlAudio.value.play();
		} catch (e) {
			// https://developer.chrome.com/blog/play-request-was-interrupted/
			// This .play() promise will be rejected if we skip to a different
			// song while it is in progress.
			if (e instanceof DOMException && e.name == "NotAllowedError") {
				// Phones may insist on the play button itself being tapped
				paused.value = true;
			}
		}
	});
}

function play() {
	if (!htmlAudio.value) {
		return;
	}
	htmlAudio.value.play();
	paused.value = false;
}

function pause() {
	if (!htmlAudio.value) {
		return;
	}
	htmlAudio.value.pause();
	paused.value = true;
	waiting.value = false;
	release();
}

async function skipPrevious() {
	const oldTrack = playback.currentTrack;
	const newTrack = await playback.previous();
	if (newTrack?.key == oldTrack?.key) {
		playFromStart();
	}
}

async function skipNext() {
	const oldTrack = playback.currentTrack;
	const newTrack = await playback.next();
	if (newTrack?.key == oldTrack?.key) {
		playFromStart();
	}
}

// Computers have it next to the page
function openPlaylist() {
	if (props.mode == "full") {
		router.push("/queue");
	} else {
		preferences.setPlaylistCollapsed(!preferences.playlistCollapsed);
	}
}

function closePlayer() {
	if (history.state?.back) {
		router.back();
	} else {
		router.push("/files");
	}
}

function seekTo(seconds: number) {
	if (!htmlAudio.value) {
		return;
	}
	htmlAudio.value.currentTime = seconds;
	pendingSeek = htmlAudio.value.readyState == HTMLMediaElement.HAVE_NOTHING ? seconds : null;
	// Shows that the song is loading, until this part of it is there
	if (!htmlAudio.value.paused) {
		holdForSeek();
	}
}

// Selecting a part of the song also plays it
function playFrom(seconds: number) {
	if (!htmlAudio.value || error.value) {
		return;
	}
	seekTo(seconds);
	if (htmlAudio.value.paused) {
		play();
		holdForSeek();
	}
}

// Not every browser remembers a position that was set before it knew anything about the song
function onLoadedMetadata() {
	if (htmlAudio.value && pendingSeek != null && Math.abs(htmlAudio.value.currentTime - pendingSeek) > 1) {
		htmlAudio.value.currentTime = pendingSeek;
	}
	pendingSeek = null;
}

// The library knows how long a song is before the browser does
function getDuration(audio: HTMLAudioElement) {
	return audio.duration || playback.currentSong?.duration || 1;
}

function onEnded(event: Event) {
	paused.value = true;
	waiting.value = false;
	skipNext();
}

function onPaused(event: Event) {
	playingSince = 0;
	waiting.value = false;
	paused.value = true;
}

function onPlaying(event: Event) {
	playingSince = playingSince || Date.now();
	paused.value = false;
	waiting.value = false;
}

function onWaiting(event: Event) {
	paused.value = false;
	waiting.value = true;
	const isStall = playingSince > 0 && Date.now() - playingSince > 500 && !htmlAudio.value?.seeking;
	isStall ? holdForRefill() : holdForStart();
}

function onTimeUpdate(event: Event) {
	if (!htmlAudio.value) {
		return;
	}
	playback.setDuration(htmlAudio.value.duration || 1);
	playback.setElapsedSeconds(htmlAudio.value.currentTime);
	findTempo(htmlAudio.value);
	preloadNextSong(htmlAudio.value);
}

// Songs without a tempo in their tags have it worked out, once there is enough data to keep playing
function findTempo(audio: HTMLAudioElement) {
	const path = playback.currentTrack?.path;
	if (path && isMissingBPM(path) && getSecondsAhead(audio) >= Math.min(10, audio.duration - 1 - audio.currentTime)) {
		detectBPM(path);
	}
}

function preloadNextSong(audio: HTMLAudioElement) {
	const nextTrack = playback.peekNext();
	if (!nextTrack || nextTrack.path == playback.currentTrack?.path) {
		preloader.cancel();
		return;
	}
	// The current song comes first: wait until it has enough data to keep playing
	if (getSecondsAhead(audio) >= Math.min(10, audio.duration - 1 - audio.currentTime)) {
		preloader.preload(makeAudioURL(nextTrack.path));
	}
}

// Browsers report the same error for files they can't play and files they can't download.
async function explainUnsupportedSource(url: string, path: string) {
	try {
		const response = await fetch(url, { headers: { "Range": "bytes=0-0" } });
		response.body?.cancel();
		if (response.status == 401) {
			return "you are no longer signed in. Reload the page to sign in again.";
		}
		if (response.status == 404) {
			return "the server could not find this file. It may have been moved, renamed or deleted.";
		}
		if (!response.ok) {
			return `the server could not read this file (error ${response.status}).`;
		}
	} catch (e) {
		return "the server could not be reached.";
	}
	const extension = getFileExtension(path).toUpperCase();
	return `your browser can't play this ${extension ? extension + " " : ""}file. The format may not be supported, or the file may be damaged.`;
}

async function onPlaybackError(event: Event) {
	const path = playback.currentTrack?.path || "";
	const songInfo = playback.currentSong ? formatSong(playback.currentSong) : getPathTail(path) || "Unknown Song";
	const errorPrefix = `'${songInfo}' could not be played because `;
	const url = audioURL.value;
	const mediaError = (event.target as HTMLAudioElement).error;
	if (!mediaError || !url) {
		return;
	}
	pause();
	let errorText;
	switch (mediaError.code) {
		case mediaError.MEDIA_ERR_NETWORK:
			errorText = errorPrefix + "the connection to the server was lost.";
			break;
		case mediaError.MEDIA_ERR_DECODE:
			errorText = errorPrefix + "the file is damaged, or uses a format your browser can't play.";
			break;
		case mediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
			errorText = errorPrefix + await explainUnsupportedSource(url, path);
			break;
		default:
			errorText = errorPrefix + `of an unknown error ('${mediaError.code}').`;
			break;
	}
	if (audioURL.value != url || !htmlAudio.value?.error) {
		return; // Another song started in the meantime
	}
	error.value = errorText;
	const throttle = true;
	notify("Playback Error", artworkURL.value, errorText, throttle);
}
</script>
