import { expect, test } from "bun:test";
import {
	msUntilNextMinute,
	scheduleMoment,
	scenePhase,
} from "../src/utils/schedule";

test("reads the weekday and clock in Berlin, whatever the visitor's zone", () => {
	expect(scheduleMoment(new Date("2026-09-23T12:00:00Z"))).toEqual({
		weekday: "Wed",
		dayIndex: 2,
		hour: 14,
		minute: 0,
		time: "14:00",
		zone: "CEST",
	});
	// Late Sunday in UTC is already Monday in Berlin.
	expect(scheduleMoment(new Date("2026-09-27T22:30:00Z"))).toMatchObject({
		weekday: "Mon",
		dayIndex: 0,
		time: "00:30",
		zone: "CEST",
	});
	expect(scheduleMoment(new Date("2026-09-23T22:30:00Z"))).toMatchObject({
		weekday: "Thu",
		dayIndex: 3,
		hour: 0,
		minute: 30,
	});
});

test("follows both daylight saving changes", () => {
	expect(scheduleMoment(new Date("2026-03-29T00:59:00Z"))).toMatchObject({
		time: "01:59",
		zone: "CET",
	});
	expect(scheduleMoment(new Date("2026-03-29T01:00:00Z"))).toMatchObject({
		time: "03:00",
		zone: "CEST",
	});
	expect(scheduleMoment(new Date("2026-10-25T00:59:00Z"))).toMatchObject({
		time: "02:59",
		zone: "CEST",
	});
	expect(scheduleMoment(new Date("2026-10-25T01:00:00Z"))).toMatchObject({
		time: "02:00",
		zone: "CET",
	});
});

test("lights the room for Berlin's hour", () => {
	const phases = Array.from({ length: 24 }, (_, hour) => scenePhase(hour));
	expect(phases.join(" ")).toBe(
		[
			"night night night deep night dusk dusk",
			"day day day day day day day day day day",
			"dusk dusk dusk night night night night",
		].join(" "),
	);
});

test("waits until the next minute boundary", () => {
	expect(msUntilNextMinute(new Date("2026-09-23T10:15:42.500Z"))).toBe(17_500);
	expect(msUntilNextMinute(new Date("2026-09-23T10:15:00.000Z"))).toBe(60_000);
});
