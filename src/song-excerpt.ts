// Downloads and decodes a short piece of a song, instead of all of it

const HEADER_SIZE = 64 * 1024;

type Read = (start: number, end: number) => Promise<Uint8Array<ArrayBuffer>>;

/**
 * Returns undefined for types of files that can't be cut into pieces
 * @param position Where the piece is, from 0 for the start of the song to 1 for its end
 */
export async function readExcerpt(url: string, position: number, seconds: number, sampleRate: number): Promise<Float32Array | undefined> {
	let size = 0;
	const read: Read = async (start, end) => {
		const response = await fetch(url, { headers: { "Range": `bytes=${Math.floor(start)}-${Math.floor(end) - 1}` } });
		size = Number(response.headers.get("Content-Range")?.split("/")[1]);
		if (response.status != 206 || !size) {
			response.body?.cancel();
			throw response;
		}
		return new Uint8Array(await response.arrayBuffer());
	};

	const header = await read(0, HEADER_SIZE);
	const cut = [cutWAV, cutFLAC, cutMP3].map(cut => cut(header, size, position, seconds, read)).find(file => file);
	const excerpt = await cut;
	if (!excerpt) {
		return undefined;
	}
	// Firefox can't do this with FLAC files, as it only reads those from their first frame on
	const audio = await new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(await excerpt.arrayBuffer());
	const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
	const length = Math.min(audio.length, Math.round(seconds * sampleRate));
	return Float32Array.from({ length }, (_, i) => channels.reduce((sum, c) => sum + c[i], 0) / channels.length);
}

function readText(bytes: Uint8Array, start: number, length: number) {
	return String.fromCharCode(...bytes.subarray(start, start + length));
}

// Also how the server sends AIFF files
function cutWAV(header: Uint8Array<ArrayBuffer>, size: number, position: number, seconds: number, read: Read): Promise<Blob> | undefined {
	if (readText(header, 0, 4) != "RIFF" || readText(header, 8, 4) != "WAVE") {
		return undefined;
	}
	const view = new DataView(header.buffer);
	let format: Uint8Array<ArrayBuffer> | undefined;
	for (let start = 12; start + 8 <= header.length;) {
		const id = readText(header, start, 4);
		const length = view.getUint32(start + 4, true);
		const content = start + 8;
		if (id == "fmt ") {
			format = header.slice(start, content + length);
		} else if (id == "data" && format) {
			const formatView = new DataView(format.buffer);
			const bytesPerSecond = formatView.getUint32(16, true);
			const block = formatView.getUint16(20, true);
			const available = Math.min(length, size - content);
			const wanted = Math.min(available, seconds * bytesPerSecond);
			const align = (n: number) => Math.floor(n / block) * block;
			const first = content + align((available - wanted) * position);
			return read(first, first + align(wanted)).then(data => {
				const numbers = new DataView(new ArrayBuffer(8));
				numbers.setUint32(0, 4 + format!.length + 8 + data.length, true);
				numbers.setUint32(4, data.length, true);
				return new Blob(["RIFF", numbers.buffer.slice(0, 4), "WAVE", format!, "data", numbers.buffer.slice(4), data]);
			});
		}
		start = content + length + length % 2;
	}
	return undefined;
}

// The first 42 bytes, without the length and the checksum, which are those of the whole song
function readFLACInfo(header: Uint8Array<ArrayBuffer>) {
	if (readText(header, 0, 4) != "fLaC") {
		return undefined;
	}
	const info = header.slice(0, 42);
	const view = new DataView(info.buffer);
	const sampleRate = view.getUint32(18) >>> 12;
	const numSamples = (info[21] & 15) * 2 ** 32 + view.getUint32(22);
	if (!sampleRate || !numSamples) {
		return undefined;
	}
	info[4] = 0x80;
	info[21] &= 0xf0;
	info.fill(0, 22);
	return { info, duration: numSamples / sampleRate };
}

function cutFLAC(header: Uint8Array<ArrayBuffer>, size: number, position: number, seconds: number, read: Read): Promise<Blob | undefined> | undefined {
	const flac = readFLACInfo(header);
	if (!flac) {
		return undefined;
	}
	const wanted = Math.min(size / 2, 1.1 * seconds * size / flac.duration);
	const first = (size - wanted) * position;
	return read(first, first + wanted).then(data => {
		for (let i = 0; i + 16 < data.length; i++) {
			if (data[i] == 0xff && (data[i + 1] & 0xfe) == 0xf8 && isFLACFrame(data, i)) {
				return new Blob([flac.info, data.subarray(i)]);
			}
		}
		return undefined;
	});
}

// Music can look like the start of a frame, but not with a matching checksum
function isFLACFrame(data: Uint8Array, start: number): boolean {
	const [blockSize, sampleRate] = [data[start + 2] >> 4, data[start + 2] & 15];
	if (!blockSize || sampleRate == 15 || (data[start + 3] & 1)) {
		return false;
	}
	let end = start + 4;
	// The number of the frame, in the style of UTF-8
	const first = data[end];
	end += first < 0x80 ? 1 : Math.clz32(~(first << 24));
	end += blockSize == 6 ? 1 : blockSize == 7 ? 2 : 0;
	end += sampleRate == 12 ? 1 : sampleRate > 12 ? 2 : 0;
	let checksum = 0;
	for (let i = start; i < end; i++) {
		checksum ^= data[i];
		for (let bit = 0; bit < 8; bit++) {
			checksum = checksum & 0x80 ? (checksum << 1 ^ 0x07) & 0xff : checksum << 1;
		}
	}
	return checksum == data[end];
}

const MP3_BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const MP3_SAMPLE_RATES = [44100, 48000, 32000];

// Length in bytes of the frame that starts here, if there is one. Only for MPEG 1 Layer 3, which nearly all MP3 files are.
function getMP3Frame(data: Uint8Array, i: number): { length: number, bytesPerSecond: number } | undefined {
	if (data[i] != 0xff || (data[i + 1] & 0xfe) != 0xfa) {
		return undefined;
	}
	const bytesPerSecond = MP3_BITRATES[data[i + 2] >> 4] * 125;
	const sampleRate = MP3_SAMPLE_RATES[(data[i + 2] >> 2) & 3];
	if (!bytesPerSecond || !sampleRate) {
		return undefined;
	}
	return { length: Math.floor(1152 * bytesPerSecond / sampleRate) + ((data[i + 2] >> 1) & 1), bytesPerSecond };
}

function findMP3Frame(data: Uint8Array): number {
	for (let i = 0; i + 4 < data.length; i++) {
		let next = i;
		let numFrames = 0;
		for (let frame = getMP3Frame(data, next); frame && numFrames < 4; frame = getMP3Frame(data, next)) {
			next += frame.length;
			numFrames++;
		}
		if (numFrames == 4) {
			return i;
		}
	}
	return -1;
}

function cutMP3(header: Uint8Array<ArrayBuffer>, size: number, position: number, seconds: number, read: Read): Promise<Blob | undefined> | undefined {
	const hasTags = readText(header, 0, 3) == "ID3";
	if (!hasTags && findMP3Frame(header) < 0) {
		return undefined;
	}
	const start = hasTags ? 10 + (header[6] << 21 | header[7] << 14 | header[8] << 7 | header[9]) : 0;
	// Enough at the highest bitrate, and more than enough at others
	const wanted = Math.min(size - start, seconds * 40_000);
	const first = start + (size - start - wanted) * position;
	return read(first, first + wanted).then(data => {
		const frame = findMP3Frame(data);
		return frame < 0 ? undefined : new Blob([data.subarray(frame)]);
	});
}
