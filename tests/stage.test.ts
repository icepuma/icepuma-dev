import { expect, test } from "bun:test";
import { STAGE_WIDTH, stageFit } from "../src/utils/stage";

test("keeps every art pixel a whole number of device pixels", () => {
	for (const [width, dpr] of [
		[1440, 1],
		[1440, 2],
		[390, 3],
		[768, 1.5],
		[320, 2],
	] as const) {
		const fit = stageFit(width, dpr);
		expect(Number.isInteger(fit.scale * dpr)).toBe(true);
		expect(fit.width).toBeLessThanOrEqual(width);
	}
});

test("fits the whole scene when it can, and crops around the focus when it cannot", () => {
	const wide = stageFit(1300, 1);
	expect(wide).toMatchObject({ scale: 3, offset: 0, width: STAGE_WIDTH * 3 });
	const phone = stageFit(390, 3);
	expect(phone.offset).toBeGreaterThan(0);
	expect(phone.offset + phone.width).toBeLessThanOrEqual(
		STAGE_WIDTH * phone.scale,
	);
});
