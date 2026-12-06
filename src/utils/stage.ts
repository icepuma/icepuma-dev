// The scene is drawn at its own resolution and shown at a whole number of
// device pixels per art pixel, so every art pixel stays square and sharp.
export const STAGE_WIDTH = 418;
export const STAGE_HEIGHT = 187;
// Where the eye should land when a narrow screen crops the scene: between the
// desk and the rug.
export const STAGE_FOCUS = 230;

export type StageFit = {
	// CSS pixels per art pixel.
	scale: number;
	// How far the scene is shifted left, in CSS pixels, when it is cropped.
	offset: number;
	width: number;
	height: number;
};

// Pick the largest whole number of device pixels per art pixel that fits the
// width. If that leaves the scene much narrower than the space, take the next
// size up and crop it around the focus instead.
export function stageFit(
	available: number,
	dpr: number,
	native = STAGE_WIDTH,
	focus = STAGE_FOCUS,
): StageFit {
	const ratio = Math.max(1, dpr);
	const space = Math.max(1, available);
	let device = Math.max(1, Math.floor((space * ratio) / native));
	if ((device * native) / ratio < space * 0.85) device += 1;
	const scale = device / ratio;
	const full = native * scale;
	const width = Math.min(space, full);
	const offset =
		full <= space
			? 0
			: Math.min(full - space, Math.max(0, focus * scale - space / 2));
	return { scale, offset, width, height: STAGE_HEIGHT * scale };
}

// Sizes the scene to its column and keeps it sized as the column changes.
export function initStage() {
	const frame = document.querySelector<HTMLElement>("[data-stage-frame]");
	if (!frame) return () => {};
	const apply = () => {
		const fit = stageFit(frame.clientWidth, window.devicePixelRatio || 1);
		frame.style.setProperty("--k", String(fit.scale));
		frame.style.setProperty("--stage-offset", `${-fit.offset}px`);
		frame.style.setProperty("--stage-width", `${fit.width}px`);
		frame.setAttribute("data-fitted", "");
	};
	// A browser zoom changes the column's CSS width too, so this also catches it.
	const observer = new ResizeObserver(apply);
	observer.observe(frame);
	apply();
	return () => observer.disconnect();
}
