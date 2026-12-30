// The Polaris API only exposes the tags it indexes. For everything else (comments, bitrate, custom
// tags, etc.), read the file itself. This only downloads the portions of the file which contain metadata.

import type { IAudioMetadata, IOptions } from "music-metadata";

import { makeOriginalFileURL } from "@/api/endpoints";
import { formatDecimal, formatFileSize, getFileExtension, getPathTail } from "@/format";

export interface MetadataField {
	label: string,
	values: string[],
}

export interface FileMetadata {
	// Tags with a well-known meaning
	details: MetadataField[],
	// Technical information about the file
	file: MetadataField[],
	// Every tag, exactly as named in the file
	tags: MetadataField[],
}

// Already displayed using data from the Polaris API
const INDEXED_TAGS = new Set([
	"title", "artist", "artists", "album", "albumArtist", "albumArtists", "year", "trackNumber", "discNumber",
	"genres", "composers", "lyricists", "labels",
]);

export const COMMENTS_LABEL = "Comments";

const LABELS: { [key: string]: string } = {
	acoustId: "AcoustID",
	acoustIdFingerprint: "AcoustID fingerprint",
	bpm: "BPM",
	comments: COMMENTS_LABEL,
	djMixers: "DJ mixers",
	isrcs: "ISRC",
	picture: "Embedded artwork",
};

export async function readFileMetadata(path: string, signal: AbortSignal): Promise<FileMetadata> {
	const { metadata, size } = await parseFile(path, { includeChapters: true }, signal);
	return {
		details: listDetails(metadata),
		file: listFileProperties(metadata, path, size),
		tags: listTags(metadata),
	};
}

// Tags which can be displayed next to a song
export interface SongTags {
	comment: string,
	bpm?: number,
}

export async function readSongTags(path: string): Promise<SongTags> {
	const { metadata } = await parseFile(path, { skipCovers: true });
	const comments = (metadata.common.comments || [])
		// Some software stores its own data in comments with a description (eg. iTunNORM)
		.filter(c => !c.descriptor)
		.map(c => c.text?.trim())
		.filter(text => text);
	return { comment: [...new Set(comments)].join("\n\n"), bpm: getBPM(metadata) };
}

// The common tags drop decimals instead of rounding
function getBPM({ native }: IAudioMetadata): number | undefined {
	for (const { id, value } of Object.values(native).flat()) {
		if (/(^|:)(TBPM|BPM|tmpo)$/i.test(id)) {
			const bpm = Math.round(parseFloat(String(value).replace(",", ".")));
			// Leave out mistakes such as 0 or 13798
			if (bpm >= 20 && bpm < 1000) {
				return bpm;
			}
		}
	}
	return undefined;
}

// In order of preference. Tag names can have a prefix (eg. `TXXX:ORGANIZATION`).
const LABEL_TAGS = [/(^|:)organi[sz]ation$/i, /(^|:)label$/i, /(^|:)(publisher|TPUB)$/i];

export async function readFileLabel(path: string): Promise<string> {
	const { metadata } = await parseFile(path, { skipCovers: true });
	const tags = Object.values(metadata.native).flat();
	for (const name of LABEL_TAGS) {
		const labels = tags
			.filter(({ id }) => name.test(id))
			.flatMap(({ value }) => value)
			.map(value => value?.toString().trim())
			.filter(value => value);
		if (labels.length) {
			return [...new Set(labels)].join(", ");
		}
	}
	return metadata.common.labels?.join(", ") || "";
}

async function parseFile(path: string, options: IOptions, signal?: AbortSignal) {
	const [{ parseFromTokenizer }, { tokenizer: makeTokenizer, parseContentRange }] = await Promise.all([
		import("music-metadata"),
		import("@tokenizer/range"),
	]);

	const client = {
		getResponse: async (method: string, range?: [number, number]) => {
			const headers = range ? { "Range": `bytes=${range[0]}-${range[1]}` } : undefined;
			const response = await fetch(makeOriginalFileURL(path), { method, headers, signal });
			if (!response.ok) {
				throw response;
			}
			const rangeHeader = response.headers.get("Content-Range");
			const contentRange = rangeHeader ? parseContentRange(rangeHeader) : undefined;
			const contentLength = response.headers.get("Content-Length");
			return {
				size: contentRange?.instanceLength ?? (contentLength ? parseInt(contentLength) : undefined),
				acceptPartialRequests: response.status == 206,
				contentRange,
				arrayBuffer: async () => new Uint8Array(await response.arrayBuffer()),
				discardBody: async () => response.body?.cancel(),
			};
		},
		abort: () => { },
	};

	const tokenizer = await makeTokenizer(client, {
		abortSignal: signal,
		avoidHeadRequests: true,
		initialChunkSize: 64 * 1024,
		minimumChunkSize: 64 * 1024,
	});
	try {
		tokenizer.fileInfo.path = getPathTail(path);
		const metadata = await parseFromTokenizer(tokenizer, options);
		return { metadata, size: tokenizer.fileInfo.size };
	} finally {
		await tokenizer.close();
	}
}

function listDetails({ common }: IAudioMetadata) {
	const fields: MetadataField[] = [];
	for (const [key, value] of Object.entries(common)) {
		if (INDEXED_TAGS.has(key) || (key == "date" && value == common.year?.toString())) {
			continue;
		}
		if (key == "customTags") {
			common.customTags?.forEach(tag => addField(fields, tag.name, tag.value));
		} else {
			addField(fields, LABELS[key] || humanize(key), value);
		}
	}
	return fields;
}

function listFileProperties({ format }: IAudioMetadata, path: string, size: number | undefined) {
	const fields: MetadataField[] = [];
	const { bitrate, sampleRate, bitsPerSample, numberOfChannels: channels, lossless } = format;
	addField(fields, "File type", getFileExtension(path).toUpperCase());
	addField(fields, "Container", format.container);
	addField(fields, "Codec", [format.codec, format.codecProfile].filter(v => v).join(", "));
	addField(fields, "Compression", lossless == undefined ? undefined : lossless ? "Lossless" : "Lossy");
	addField(fields, "Bitrate", bitrate && `${Math.round(bitrate / 1000)} kbps`);
	addField(fields, "Sample rate", sampleRate && `${formatDecimal(sampleRate / 1000)} kHz`);
	addField(fields, "Bit depth", bitsPerSample && `${bitsPerSample}-bit`);
	addField(fields, "Channels", channels == 1 ? "1 (mono)" : channels == 2 ? "2 (stereo)" : channels);
	addField(fields, "Encoder", format.tool);
	addField(fields, "Size", size && formatFileSize(size));
	addField(fields, "Tag format", format.tagTypes);
	return fields;
}

function listTags({ native }: IAudioMetadata) {
	const fields: MetadataField[] = [];
	const hasSeveralFormats = Object.keys(native).length > 1;
	for (const [format, tags] of Object.entries(native)) {
		for (const { id, value } of tags || []) {
			addField(fields, hasSeveralFormats ? `${id} (${format})` : id, value);
		}
	}
	return fields;
}

// Repeated tags are merged into a single field
function addField(fields: MetadataField[], label: string, value: unknown) {
	const values = (Array.isArray(value) ? value : [value]).map(formatValue).filter(v => v.length);
	if (!values.length) {
		return;
	}
	const existing = fields.find(f => f.label == label);
	if (existing) {
		existing.values.push(...values);
	} else {
		fields.push({ label, values });
	}
}

function formatValue(value: unknown): string {
	if (value == undefined) {
		return "";
	}
	if (value instanceof Uint8Array) {
		const text = new TextDecoder().decode(value).replace(/\0+$/, "");
		return /^[\x20-\x7e]{1,200}$/.test(text) ? text : `Binary data, ${formatFileSize(value.length)}`;
	}
	if (value instanceof Date) {
		return value.toISOString();
	}
	if (Array.isArray(value)) {
		return value.map(formatValue).filter(v => v.length).join(", ");
	}
	if (typeof value != "object") {
		return String(value).replace(/\0/g, "").trim();
	}

	const object = value as { [key: string]: unknown };
	if (object.data instanceof Uint8Array) {
		return [object.type, object.description, object.format, formatFileSize(object.data.length)].filter(v => v).join(", ");
	}
	if (typeof object.dB == "number") {
		return `${formatDecimal(object.dB)} dB`;
	}
	if ("text" in object || "syncText" in object) {
		const lines = Array.isArray(object.syncText) ? object.syncText.map(line => line.text).join("\n") : "";
		const text = formatValue(object.text) || lines;
		const descriptor = formatValue(object.descriptor);
		return text && descriptor ? `${descriptor}: ${text}` : text;
	}
	return Object.entries(object)
		.map(([key, v]) => [humanize(key), formatValue(v)])
		.filter(([_, v]) => v.length)
		.map(([key, v]) => `${key}: ${v}`)
		.join(", ");
}

// eg. mbArtistId -> MusicBrainz artist ID
function humanize(key: string) {
	const words = key
		.replace(/^mb(?=[A-Z])/, "MusicBrainz")
		.replace(/_/g, " ")
		.replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`)
		.replace(/^Music brainz/, "MusicBrainz")
		.replace(/\bid\b/g, "ID");
	return words.charAt(0).toUpperCase() + words.slice(1);
}
