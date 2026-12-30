// A white rabbit that stands upright and dances, in the style of video game artwork from the 1980s: shaded shapes,
// reduced to a few colors with dots in between. Drawn when the page loads, which is smaller than storing each frame.

export const SPRITE_WIDTH = 62;
export const SPRITE_HEIGHT = 78;
export const DANCE_FRAMES = 12;

const colors: Record<string, string> = {
	k: "#2b2145", // Outline
	d: "#6f66ab", // Fur, from dark to light
	m: "#aaa6d8",
	l: "#dcdcf2",
	w: "#ffffff",
	q: "#cf7288", // Ears, nose and bow tie
	p: "#f7b0b4",
	r: "#a83a5a", // Reflection in the eyes
	x: "#14545f", // Waistcoat, from dark to light
	y: "#1f8a94",
	z: "#4fc3c8",
};

type Material = "fur" | "pink" | "cloth";
type Pixel = { depth: number, part: string, light: number, material: Material };
type Point = [x: number, y: number];
type Shape = {
	part: string,
	depth: number, // Larger is closer
	angle?: number,
	material?: Material | ((u: number, v: number) => Material),
	shade?: number, // Darkens parts that are further away
	thickness?: number,
};

const light = [-0.38, -0.7, 0.6];

const dots = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(row => row.map(n => (n + 0.5) / 16 - 0.5));

class Canvas {
	pixels: (Pixel | undefined)[][] = [...Array(SPRITE_HEIGHT)].map(() => Array(SPRITE_WIDTH).fill(undefined));

	ellipse([cx, cy]: Point, rx: number, ry: number, shape: Shape) {
		const { part, depth, angle = 0, material = "fur", shade = 0, thickness = Math.min(rx, ry) } = shape;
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
					light: amount - shade,
					material: typeof material == "function" ? material(u, v) : material,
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
			const { depth, part, material } = pixel;
			if (material != "pink" && neighbors.some(n => n && n.part != part && n.depth > depth + 1.5)) {
				return material == "cloth" ? "x" : "d";
			}
			const amount = pixel.light + dots[y % 4][x % 4] * 0.26;
			switch (material) {
				case "pink": return amount > 0.4 ? "p" : "q";
				case "cloth": return amount > 0.72 ? "z" : amount > 0.2 ? "y" : "x";
				default: return amount > 0.62 ? "w" : amount > 0.34 ? "l" : amount > 0.04 ? "m" : "d";
			}
		}));
	}
}

function drawFrame(frame: number): string[][] {
	const canvas = new Canvas();
	const phase = frame / DANCE_FRAMES * 2 * Math.PI;
	const swing = Math.sin(phase);
	const bob = (1 - Math.cos(2 * phase)) * 1.1;

	const hips: Point = [29 + swing * 3, 53 + bob];
	const chest: Point = [30 + swing * 1.2, 42 + bob];
	const head: Point = [32 - swing * 1.6, 26.5 + bob * 0.8];
	const tilt = -swing * 0.13;

	// Moves with the head
	const onHead = (x: number, y: number): Point => [
		head[0] + x * Math.cos(tilt) - y * Math.sin(tilt),
		head[1] + x * Math.sin(tilt) + y * Math.cos(tilt),
	];

	canvas.ellipse([hips[0] - 11.5 - swing, hips[1] + 2], 4.6, 4.4, { part: "tail", depth: -12 });

	// Legs take turns to step
	for (const [side, x, depth, shade] of [[1, 37, -4, 0.14], [-1, 21, 3, 0]]) {
		const lift = Math.max(0, side * swing) * 6;
		const foot: Point = [x + side * lift * 0.5, 73 - lift];
		const knee: Point = [(hips[0] + side * 5 + foot[0]) / 2 + side * (1.5 + bob), (hips[1] + foot[1]) / 2 + 1 - lift * 0.3];
		const leg = { part: `leg${side}`, depth, shade };
		canvas.limb([hips[0] + side * 5, hips[1] + 2], knee, 6, 4.4, leg);
		canvas.limb(knee, foot, 4.4, 3, leg);
		canvas.ellipse([foot[0] + 2.5, foot[1] + 1.4], 7, 2.9, { part: `foot${side}`, depth: depth + 4, shade, angle: -side * lift * 0.05 });
	}

	const lean = Math.atan2(chest[0] - hips[0], hips[1] - chest[1]);
	canvas.ellipse(hips, 9.6, 8.6, { part: "body", depth: 1 });
	canvas.ellipse(chest, 8.8, 10.5, {
		part: "body", depth: 2, angle: lean,
		material: (u, v) => v > -0.8 && v < 0.72 && Math.abs(u - 0.25 + v * 0.05) > 0.16 + v * 0.16 ? "cloth" : "fur",
	});

	// One arm goes up while the other goes down
	for (const [side, depth, shade] of [[1, -3, 0.12], [-1, 9, 0]]) {
		const raise = -side * Math.sin(phase + 0.35);
		const shoulder: Point = [chest[0] + side * 7.5, chest[1] - 5];
		const elbow: Point = [shoulder[0] + side * (7.5 - Math.abs(raise)) + (side > 0 ? Math.max(0, raise) * 2.5 : 0), shoulder[1] + 3 - raise * 5];
		const hand: Point = [elbow[0] + side * (3.5 - raise), elbow[1] - 2 - raise * 8.5];
		const arm = { part: `arm${side}`, depth, shade };
		canvas.limb(shoulder, elbow, 3.7, 3, arm);
		canvas.limb(elbow, hand, 3, 2.7, arm);
		canvas.ellipse(hand, 3.7, 3.6, { ...arm, part: `hand${side}`, depth: depth + 2 });
	}

	// The ears follow a moment later
	const follow = Math.sin(phase - 0.9);
	for (const [side, depth, shade] of [[1, 2, 0.1], [-1, 6, 0]]) {
		const angle = tilt + side * 0.2 + follow * 0.13;
		const base = onHead(side * 4.6 + 0.4, -6);
		const middle: Point = [base[0] + Math.sin(angle) * 8.5, base[1] - Math.cos(angle) * 8.5];
		canvas.ellipse(middle, 3.5, 10, { part: `ear${side}`, depth, shade, angle });
		canvas.ellipse([middle[0] + 0.4, middle[1] + 0.6], 1.6, 7.4, { part: `ear${side}`, depth: depth + 3, shade, angle, material: "pink" });
	}

	canvas.ellipse(head, 10.6, 9.2, { part: "head", depth: 10, angle: tilt });
	canvas.ellipse(onHead(3.6, 4.2), 6.6, 4.8, { part: "head", depth: 15, angle: tilt, thickness: 6 });

	const rows = canvas.toRows();
	const put = ([x, y]: Point, picture: string[]) => picture.forEach((line, j) => [...line].forEach((color, i) => {
		const row = rows[Math.round(y) + j];
		if (color != "." && row?.[Math.round(x) + i] != undefined) {
			row[Math.round(x) + i] = color;
		}
	}));

	const isBlinking = frame == DANCE_FRAMES - 2;
	put(onHead(-3.5, -3), isBlinking ? ["....", "....", "kkkk", ".dd."] : [".kk.", "kwkk", "kkkk", "krrk", ".kk."]);
	put(onHead(5, -3), isBlinking ? ["...", "...", "kkk", ".d."] : [".k.", "wkk", "kkk", "krk", ".k."]);
	put(onHead(2.6, 1.6), ["pppp", ".qq."]);
	put(onHead(0.6, 3.8), ["...kk...", "k..kk..k", ".kk..kk."]);
	put([chest[0] - 1.5, chest[1] - 7.5], ["qq..qq.", "qpqqpq.", "qq..qq."]);

	return rows;
}

const frames = [...Array(DANCE_FRAMES).keys()].map(drawFrame);

/**
 * One frame of the dance, as an SVG path for each color.
 * @param frame Counts up from 0, which is the rabbit standing still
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
