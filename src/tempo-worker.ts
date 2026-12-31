import { estimateBPM } from "@/tempo";

// Away from the rest of the page, which would stutter otherwise
self.onmessage = ({ data }: MessageEvent<Float32Array>) => self.postMessage(estimateBPM(data)?.bpm);
