// The monitor on the desk is a tiny screen of its own: 28 by 26 art pixels,
// drawn a frame at a time from a 16-colour-style palette. Frames are pure
// functions of the program and a tick, so they can be tested without a canvas.
export const SCREEN_WIDTH = 28;
export const SCREEN_HEIGHT = 26;
export const FRAME_MS = 125;

// 0 is the dark screen glass; the rest are phosphor colours.
export const PALETTE = [
	"#100c35",
	"#2a2f7a",
	"#66ccdd",
	"#77dd99",
	"#ffb45a",
	"#ff7799",
	"#eeeedd",
	"#ff4455",
] as const;

const GLASS = 0;
const DIM = 1;
const CYAN = 2;
const GREEN = 3;
const AMBER = 4;
const PINK = 5;
const WHITE = 6;
const RED = 7;

// Programs a visitor can switch between by selecting the monitor. "stars" is
// the 3 a.m. screensaver and "alarm" belongs to the incident; neither is in
// the rotation.
export const PROGRAMS = ["code", "uptime", "boot", "paw"] as const;
export type Program = (typeof PROGRAMS)[number] | "stars" | "alarm";

export const PROGRAM_LABELS: Record<Program, string> = {
	code: "an editor, scrolling through Rust",
	uptime: "an uptime graph, all green",
	boot: "intar booting nine training VMs",
	paw: "a blinking paw print",
	stars: "a starfield screensaver",
	alarm: "a red alarm",
};

export function nextProgram(current: Program): Program {
	const index = PROGRAMS.indexOf(current as (typeof PROGRAMS)[number]);
	return PROGRAMS[(index + 1) % PROGRAMS.length] ?? "code";
}

// A small integer hash, so the "random" code and stars are the same on every
// visit and in every test.
export function noise(n: number) {
	let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
	x ^= x >>> 13;
	x = Math.imul(x, 0xc2b2ae35);
	x ^= x >>> 16;
	return (x >>> 0) / 4294967296;
}

type Screen = {
	pixels: Uint8Array;
	set: (x: number, y: number, color: number) => void;
};

function screen(width: number, height: number): Screen {
	const pixels = new Uint8Array(width * height);
	return {
		pixels,
		set(x, y, color) {
			if (x < 0 || y < 0 || x >= width || y >= height) return;
			pixels[y * width + x] = color;
		},
	};
}

// Lines of code as runs of coloured pixels, scrolling up a pixel per tick,
// with a blinking cursor on the line being typed.
function code(s: Screen, tick: number, w: number, h: number) {
	const colors = [CYAN, GREEN, AMBER, PINK, WHITE, WHITE];
	for (let y = 1; y < h - 1; y += 1) {
		const row = y + tick;
		if (row % 2) continue;
		const line = Math.floor(row / 2);
		if (noise(line * 7) < 0.15) continue;
		let x = 2 + Math.floor(noise(line * 13) * 3) * 2;
		const end = 4 + Math.floor(noise(line * 17) * (w - 6));
		let token = 0;
		while (x < Math.min(end, w - 2)) {
			const length = 2 + Math.floor(noise(line * 31 + token) * 4);
			const color =
				colors[Math.floor(noise(line * 53 + token) * colors.length)] ?? WHITE;
			for (let i = 0; i < length && x < w - 2; i += 1) s.set(x++, y, color);
			x += 1;
			token += 1;
		}
	}
	if (tick % 4 < 2) {
		s.set(3, h - 3, WHITE);
		s.set(4, h - 3, WHITE);
	}
}

// A moving graph that never dips under the line, and a lamp that says so.
function uptime(s: Screen, tick: number, w: number, h: number) {
	for (let x = 2; x < w - 2; x += 1) s.set(x, 3, DIM);
	s.set(3, 1, tick % 8 < 6 ? GREEN : GLASS);
	s.set(4, 1, tick % 8 < 6 ? GREEN : GLASS);
	const base = h - 3;
	for (let x = 2; x < w - 2; x += 1) {
		const t = (x + tick) / 3;
		const value = 0.55 + 0.2 * Math.sin(t) + 0.12 * noise(x + tick);
		const top = Math.round(base - value * (h - 9));
		for (let y = top; y <= base; y += 1) s.set(x, y, y === top ? GREEN : DIM);
	}
	for (let x = 2; x < w - 2; x += 2) s.set(x, 8, AMBER);
}

// Nine VMs come up one after another, then all of them blink green.
function boot(s: Screen, tick: number, _w: number, _h: number) {
	const cycle = tick % 36;
	for (let i = 0; i < 9; i += 1) {
		const col = i % 3;
		const row = Math.floor(i / 3);
		const lit = cycle > i * 2 + 2;
		const done = cycle > 22 && cycle % 4 < 2;
		const color = done ? GREEN : lit ? CYAN : DIM;
		for (let y = 0; y < 5; y += 1)
			for (let x = 0; x < 6; x += 1) {
				const edge = x === 0 || y === 0 || x === 5 || y === 4;
				if (edge || lit) s.set(3 + col * 8 + x, 4 + row * 7 + y, color);
			}
	}
}

const PAW = [
	"..##..##..",
	"..##..##..",
	"##......##",
	"##......##",
	"...####...",
	"..######..",
	"..######..",
	"...####...",
];

function paw(s: Screen, tick: number, w: number, h: number) {
	const color = tick % 8 < 4 ? PINK : AMBER;
	const left = Math.floor((w - 10) / 2);
	const top = Math.floor((h - PAW.length) / 2);
	PAW.forEach((line, y) => {
		[...line].forEach((cell, x) => {
			if (cell === "#") s.set(left + x, top + y, color);
		});
	});
}

// Stars fly out from the middle of the screen.
function stars(s: Screen, tick: number, w: number, h: number) {
	const cx = w / 2;
	const cy = h / 2;
	for (let i = 0; i < 18; i += 1) {
		const angle = noise(i * 97) * Math.PI * 2;
		const speed = 0.4 + noise(i * 89);
		const life = ((tick + Math.floor(noise(i * 7) * 40)) % 40) / 40;
		const r = life * speed * w * 0.7;
		const x = Math.round(cx + Math.cos(angle) * r);
		const y = Math.round(cy + Math.sin(angle) * r);
		s.set(x, y, life > 0.55 ? WHITE : DIM);
	}
}

const BANG = ["##", "##", "##", "##", "##", "..", "##"];

function alarm(s: Screen, tick: number, w: number, h: number) {
	const on = tick % 4 < 2;
	for (let x = 0; x < w; x += 1) {
		s.set(x, 0, on ? RED : DIM);
		s.set(x, h - 1, on ? RED : DIM);
	}
	for (let y = 0; y < h; y += 1) {
		s.set(0, y, on ? RED : DIM);
		s.set(w - 1, y, on ? RED : DIM);
	}
	const left = Math.floor(w / 2) - 1;
	const top = Math.floor((h - BANG.length) / 2);
	BANG.forEach((line, y) => {
		[...line].forEach((cell, x) => {
			if (cell === "#") s.set(left + x, top + y, on ? RED : AMBER);
		});
	});
}

const DRAW: Record<
	Program,
	(s: Screen, tick: number, w: number, h: number) => void
> = { code, uptime, boot, paw, stars, alarm };

// One frame as palette indices, row by row. The four corners stay dark, as
// the glass of a tube screen curves away there.
export function frame(
	program: Program,
	tick: number,
	width = SCREEN_WIDTH,
	height = SCREEN_HEIGHT,
) {
	const s = screen(width, height);
	DRAW[program](s, tick, width, height);
	for (const [x, y] of [
		[0, 0],
		[width - 1, 0],
		[0, height - 1],
		[width - 1, height - 1],
	] as const)
		s.set(x, y, GLASS);
	return s.pixels;
}

const RGB = PALETTE.map((hex) => [
	Number.parseInt(hex.slice(1, 3), 16),
	Number.parseInt(hex.slice(3, 5), 16),
	Number.parseInt(hex.slice(5, 7), 16),
]);

export type Monitor = {
	program: () => Program;
	show: (program: Program) => void;
	setRunning: (running: boolean) => void;
};

// Draws the monitor into its canvas. It runs at eight frames a second while
// the scene is playing and on screen, and holds a still frame otherwise.
export function initMonitor(canvas: HTMLCanvasElement | null): Monitor | null {
	const context = canvas?.getContext("2d");
	if (!canvas || !context) return null;
	const image = context.createImageData(SCREEN_WIDTH, SCREEN_HEIGHT);
	let current: Program = "code";
	let tick = 0;
	let running = false;
	let timer = 0;

	const draw = () => {
		const pixels = frame(current, tick);
		pixels.forEach((index, i) => {
			const [r = 0, g = 0, b = 0] = RGB[index] ?? [];
			image.data.set([r, g, b, 255], i * 4);
		});
		context.putImageData(image, 0, 0);
	};

	const loop = () => {
		tick += 1;
		draw();
		timer = window.setTimeout(loop, FRAME_MS);
	};

	draw();
	return {
		program: () => current,
		show(program) {
			current = program;
			tick = 0;
			draw();
		},
		setRunning(next) {
			if (next === running) return;
			running = next;
			window.clearTimeout(timer);
			if (running) timer = window.setTimeout(loop, FRAME_MS);
		},
	};
}
