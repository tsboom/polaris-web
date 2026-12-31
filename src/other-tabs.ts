import { onScopeDispose } from "vue";

type Message = { type: "ask", from: string } | { type: "playing", to: string };

const REPLY_TIME = 250;

// Lets a page find out whether music already plays in another tab of the same browser
export function useOtherTabs(isPlaying: () => boolean) {
	const id = Math.random().toString(36).slice(2);
	const channel = "BroadcastChannel" in window ? new BroadcastChannel("polaris-playback") : undefined;
	let isAsking = false;
	let isAnswered = false;

	channel?.addEventListener("message", ({ data }: MessageEvent<Message>) => {
		if (data.type == "ask") {
			// Tabs that open at the same time, like after a crash, must not all play
			if (isPlaying() || (isAsking && id < data.from)) {
				channel.postMessage({ type: "playing", to: data.from } satisfies Message);
			}
		} else if (data.to == id) {
			isAnswered = true;
		}
	});
	onScopeDispose(() => channel?.close());

	async function isPlayingElsewhere(): Promise<boolean> {
		if (!channel) {
			return false;
		}
		isAsking = true;
		isAnswered = false;
		channel.postMessage({ type: "ask", from: id } satisfies Message);
		await new Promise(resolve => setTimeout(resolve, REPLY_TIME));
		isAsking = false;
		return isAnswered;
	}

	return { isPlayingElsewhere };
}
