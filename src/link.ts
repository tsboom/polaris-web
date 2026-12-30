import { Directive } from "vue";

function onKeyDown(event: KeyboardEvent) {
	if (event.key == "Enter" && event.target == event.currentTarget) {
		event.preventDefault();
		event.stopPropagation();
		(event.currentTarget as HTMLElement).click();
	}
}

function update(el: HTMLElement, isLink: boolean) {
	if (isLink) {
		el.setAttribute("role", "link");
		el.setAttribute("tabindex", "0");
	} else {
		el.removeAttribute("role");
		el.removeAttribute("tabindex");
	}
}

/** Lets the keyboard and screen readers use text and covers that lead somewhere when clicked. Set to false when they don't. */
export const vLink: Directive<HTMLElement, boolean | undefined> = {
	mounted(el, { value }) {
		el.addEventListener("keydown", onKeyDown);
		update(el, value !== false);
	},
	updated(el, { value, oldValue }) {
		if (value !== oldValue) {
			update(el, value !== false);
		}
	},
};
