import { computed, ref } from "vue";

// Genres with many kinds, such as "Deep House" and "Dub Techno"
const families = ["House", "Techno"];

export interface GenreEntry {
	name: string,
	// Listed below this genre
	family?: string,
	numKinds: number,
}

export function getFamily(name: string) {
	return families.find(family => name != family && new RegExp(`[ -]${family}$`, "i").test(name));
}

/** Lists kinds of house and techno right after House and Techno, and only while these are open */
export function useGenreFamilies(getNames: () => string[], options: { isFlat: () => boolean, getPinned?: () => string[] }) {
	const open = ref<string>();
	let timer: number | undefined;

	const entries = computed<GenreEntry[]>(() => {
		const names = getNames();
		if (options.isFlat()) {
			return names.map(name => ({ name, numKinds: 0 }));
		}
		const kinds = new Map(families.filter(f => names.includes(f)).map(f => [f, names.filter(name => getFamily(name) == f)]));
		const pinned = options.getPinned?.() || [];
		return names.flatMap(name => {
			const family = getFamily(name);
			if (family && kinds.has(family)) {
				return [];
			}
			const own = kinds.get(name) || [];
			const visible = open.value == name ? own : own.filter(kind => pinned.includes(kind));
			return [{ name, numKinds: own.length }, ...visible.map(kind => ({ name: kind, family: name, numKinds: 0 }))];
		});
	});

	function set(family: string | undefined) {
		clearTimeout(timer);
		open.value = family;
	}

	return {
		entries, open,
		// Waits a moment, as tags move when a family opens while the mouse is only passing by
		onPointerEnter(event: PointerEvent, entry: GenreEntry) {
			clearTimeout(timer);
			if (event.pointerType == "mouse" && entry.numKinds) {
				timer = window.setTimeout(() => set(entry.name), 150);
			}
		},
		// Leaving the whole list, as tags would otherwise move away from the mouse
		onPointerLeave(event: PointerEvent) {
			if (event.pointerType == "mouse") {
				set(undefined);
			}
		},
		onToggle(event: MouseEvent, entry: GenreEntry) {
			// The mouse already opened it by being there
			const isMouse = (event as PointerEvent).pointerType == "mouse";
			set(open.value == entry.name && !isMouse ? undefined : entry.name);
		},
		close: () => set(undefined),
	};
}
