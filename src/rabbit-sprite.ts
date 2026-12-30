// A round white rabbit that stands upright and dances, as a simple pixel cartoon: an outline, white fur and a single
// shadow. Drawn when the page loads, which is smaller than storing each frame.

export const SPRITE_WIDTH = 70;
export const SPRITE_HEIGHT = 74;
export const DANCE_FRAMES = 16;

const colors: Record<string, string> = {
	k: "#2b2145", // Outline and face
	s: "#cbc6ea", // Shadow
	w: "#ffffff", // Fur
	p: "#f7b0b4", // Ears and nose
};

type Material = "fur" | "pink";
type Pixel = { depth: number, part: string, light: number, material: Material };
type Point = [x: number, y: number];
type Shape = {
	part: string,
	depth: number, // Larger is closer
	angle?: number,
	material?: Material,
	thickness?: number,
};

const light = [-0.38, -0.7, 0.6];

class Canvas {
	pixels: (Pixel | undefined)[][] = [...Array(SPRITE_HEIGHT)].map(() => Array(SPRITE_WIDTH).fill(undefined));

	ellipse([cx, cy]: Point, rx: number, ry: number, shape: Shape) {
		const { part, depth, angle = 0, material = "fur", thickness = Math.min(rx, ry) } = shape;
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
		for (let y = 0; y < SPRITE_HEIGHT; y++) {
			for (let x = 0; x < SPRITE_WIDTH; x++) {
				const u = ((x - cx) * cos + (y - cy) * sin) / rx;
				const v = (-(x - cx) * sin + (y - cy) * cos) / ry;
				const w2 = 1 - u * u - v * v;
				const pixelDepth = depth + Math.sqrt(Math.max(0, w2)) * thickness;
				if (w2 < 0 || pixelDepth <= (this.pixels[y][x]?.depth ?? -Infinity)) {
					continue;
				}
				const normal = [u / rx * cos - v / ry * sin, u / rx * sin + v / ry * cos, Math.sqrt(w2) / thickness];
				const amount = normal.reduce((sum, n, i) => sum + n * light[i], 0) / Math.hypot(...normal);
				this.pixels[y][x] = {
					depth: pixelDepth,
					part,
					light: amount,
					material,
				};
			}
		}
	}

	limb(from: Point, to: Point, fromRadius: number, toRadius: number, shape: Shape) {
		const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]));
		for (let i = 0; i <= steps; i++) {
			const t = i / steps;
			const radius = fromRadius + (toRadius - fromRadius) * t;
			this.ellipse([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], radius, radius, shape);
		}
	}

	toRows(): string[][] {
		const near = (x: number, y: number) =>
			[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => this.pixels[y + j]?.[x + i]);
		return this.pixels.map((row, y) => row.map((pixel, x) => {
			const neighbors = near(x, y);
			if (!pixel) {
				return neighbors.some(n => n) ? "k" : " ";
			}
			const { depth, part, material, light: amount } = pixel;
			if (material == "pink") {
				return "p";
			}
			if (neighbors.some(n => n && n.part != part && n.depth > depth + 1.5)) {
				return "k";
			}
			return amount > -0.12 ? "w" : "s";
		}));
	}
}

function drawFrame(frame: number): string[][] {
	const canvas = new Canvas();
	const phase = frame / DANCE_FRAMES * 2 * Math.PI;
	// The hips go all the way to each side, and the shoulders and head lean the other way
	const swing = Math.sin(phase);
	const bob = (1 - Math.cos(2 * phase)) * 0.9;

	const hips: Point = [35 + swing * 7, 49 + bob];
	const chest: Point = [35 + swing * 1.5, 37 + bob];
	const head: Point = [35 - swing * 2.5, 24 + bob * 0.7];
	const tilt = -swing * 0.1;

	// Moves with the head
	const onHead = (x: number, y: number): Point => [
		head[0] + x * Math.cos(tilt) - y * Math.sin(tilt),
		head[1] + x * Math.sin(tilt) + y * Math.cos(tilt),
	];

	canvas.ellipse([hips[0] - 16.5, hips[1] + 3], 5, 4.8, { part: "tail", depth: -14 });

	// The feet stay on the floor, and the heel without weight on it lifts
	for (const side of [1, -1]) {
		const lift = Math.max(0, -side * swing) * 3;
		const foot: Point = [35 + side * 9, 68 - lift];
		canvas.limb([hips[0] + side * 7, hips[1] + 6], foot, 7, 5, { part: "body", depth: 0 });
		canvas.ellipse([foot[0] + side * 2, foot[1] + 1], 7.6, 3.4, { part: `foot${side}`, depth: 8, angle: side * lift * 0.08 });
	}

	const lean = Math.atan2(chest[0] - hips[0], hips[1] - chest[1]);
	canvas.ellipse(hips, 16.5, 13.5, { part: "body", depth: 1, angle: swing * 0.12 });
	canvas.ellipse(chest, 12, 11, { part: "body", depth: 1, angle: lean });

	// The arms swing against the hips
	for (const side of [1, -1]) {
		const raise = -side * Math.sin(phase + 0.3);
		const shoulder: Point = [chest[0] + side * 10, chest[1] - 3];
		const hand: Point = [shoulder[0] + side * (9 - Math.abs(raise) * 1.5), shoulder[1] + 1 - raise * 8];
		canvas.limb(shoulder, hand, 4.4, 3.9, { part: `arm${side}`, depth: 16 });
	}

	// The ears follow a moment later
	const follow = Math.sin(phase - 0.9);
	for (const side of [1, -1]) {
		const angle = tilt + side * 0.16 + follow * 0.16;
		const base = onHead(side * 5, -6);
		const middle: Point = [base[0] + Math.sin(angle) * 8, base[1] - Math.cos(angle) * 8];
		canvas.ellipse(middle, 3.9, 9.6, { part: `ear${side}`, depth: 0, angle });
		canvas.ellipse([middle[0], middle[1] + 0.5], 1.6, 6.4, { part: `ear${side}`, depth: 4, angle, material: "pink" });
	}

	canvas.ellipse(head, 13, 10.4, { part: "head", depth: 24, angle: tilt });

	const rows = canvas.toRows();
	const put = ([x, y]: Point, picture: string[]) => picture.forEach((line, j) => [...line].forEach((color, i) => {
		const row = rows[Math.round(y) + j];
		if (color != "." && row?.[Math.round(x) + i] != undefined) {
			row[Math.round(x) + i] = color;
		}
	}));

	// Dots for eyes, which become lines at the end of each swing
	const areEyesClosed = Math.abs(swing) > 0.9;
	for (const x of [-6, 5]) {
		put(onHead(x - 1, -1), areEyesClosed ? ["....", "kkkk"] : [".kk.", ".kk."]);
	}
	put(onHead(-1, 2), ["ppp", ".p."]);
	put(onHead(-2, 4), ["k.k.k", ".k.k."]);

	return rows;
}

const frames = [...Array(DANCE_FRAMES).keys()].map(drawFrame);

/**
 * One frame of the dance, as an SVG path for each color.
 * @param frame Counts up from 0, which is the rabbit standing up straight
 */
export function drawRabbit(frame: number): { color: string, path: string }[] {
	const paths: Record<string, string> = {};
	frames[frame % DANCE_FRAMES].forEach((row, y) => {
		// Pixels of the same color next to each other become one rectangle
		for (const { 0: run, index: x } of row.join("").matchAll(/([a-z])\1*/g)) {
			paths[run[0]] = `${paths[run[0]] || ""}M${x} ${y}h${run.length}v1h-${run.length}z`;
		}
	});
	return Object.entries(paths).map(([key, path]) => ({ color: colors[key], path }));
}
