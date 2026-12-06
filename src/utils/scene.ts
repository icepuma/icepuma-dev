import {
	initMonitor,
	nextProgram,
	PROGRAM_LABELS,
	type Program,
} from "@/utils/monitor";
import {
	msUntilNextMinute,
	scenePhase,
	scheduleMoment,
} from "@/utils/schedule";
import {
	ARROW_CODE,
	isSecret,
	markFound,
	morse,
	readFound,
	SECRETS,
	type SecretId,
	safeStorage,
	sequence,
} from "@/utils/secrets";

const LINES = {
	day: "Afternoon on the Havel. Hedi has claimed the warm spot on the rug.",
	dusk: "The sky over Eiswerder turns pink. The pager stays quiet.",
	night:
		"Late in Spandau. The rack hums, Hedi snores, and the last deploy is green.",
	deep: "03:00. Nothing is on fire. Only the monitor is still awake. Go to bed.",
} as const;

const reduced = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Shows how many secrets this visitor has found, once there is at least one.
export function updateSecretsCount() {
	const found = readFound(safeStorage()).length;
	for (const counter of document.querySelectorAll<HTMLElement>(
		"[data-secrets-count]",
	)) {
		counter.hidden = found === 0;
		const value = counter.querySelector("[data-secrets-value]");
		if (value) value.textContent = `${found}/${SECRETS.length}`;
	}
}

// Polite, so a find never interrupts what a screen reader is saying.
export function announce(text: string) {
	const region = document.querySelector<HTMLElement>("[data-announce]");
	if (!region) return;
	region.textContent = "";
	window.setTimeout(() => {
		region.textContent = text;
	}, 50);
}

export function found(id: SecretId) {
	if (!markFound(safeStorage(), id)) return;
	const secret = SECRETS.find((item) => item.id === id);
	const count = readFound(safeStorage()).length;
	updateSecretsCount();
	announce(`Secret found: ${secret?.name}. ${count} of ${SECRETS.length}.`);
}

function editable(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable ||
			["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
	);
}

export function initScene(now: () => Date = () => new Date()) {
	const stage = document.querySelector<HTMLElement>("[data-stage]");
	if (!stage) return;
	const root = document.documentElement;
	const params = new URLSearchParams(window.location.search);
	const forcedHour = params.has("hour") ? Number(params.get("hour")) : null;
	const monitor = initMonitor(
		stage.querySelector<HTMLCanvasElement>("[data-screen]"),
	);
	const dialogue = document.querySelector<HTMLElement>("[data-dialogue]");
	const programLabel = stage.querySelector("[data-program-label]");
	let phase = "";
	let typing = 0;
	let onScreen = true;
	let incident = false;
	let hediTimer = 0;
	let atEnd = false;

	// The dialogue box types its line out; the whole line is in the page at
	// once for anyone not watching it type.
	const say = (text: string, speaker = "") => {
		if (!dialogue) return;
		window.clearInterval(typing);
		const who = dialogue.querySelector<HTMLElement>("[data-speaker]");
		const line = dialogue.querySelector<HTMLElement>("[data-line]");
		if (who) {
			who.textContent = speaker;
			who.hidden = !speaker;
		}
		if (!line) return;
		line.setAttribute("aria-label", text);
		if (reduced() || root.hasAttribute("data-paused")) {
			line.textContent = text;
			return;
		}
		let shown = 0;
		line.textContent = "";
		typing = window.setInterval(() => {
			shown += 1;
			line.textContent = text.slice(0, shown);
			if (shown >= text.length) window.clearInterval(typing);
		}, 24);
	};

	const running = () =>
		!root.hasAttribute("data-paused") && !reduced() && !document.hidden;

	const sync = () => monitor?.setRunning(running() && onScreen);

	const show = (program: Program) => {
		monitor?.show(program);
		if (programLabel) programLabel.textContent = PROGRAM_LABELS[program];
	};

	// The light follows Berlin's clock, checked on each new minute.
	let clockTimer = 0;
	const tick = () => {
		const moment = scheduleMoment(now());
		for (const clock of document.querySelectorAll<HTMLElement>(
			"[data-clock]",
		)) {
			clock.textContent = `${moment.time} ${moment.zone}`;
			clock.setAttribute("datetime", moment.time);
		}
		const next = scenePhase(forcedHour ?? moment.hour);
		if (next !== phase) {
			const first = !phase;
			phase = next;
			stage.dataset.phase = next;
			if (!incident) show(next === "deep" ? "stars" : "code");
			if (first || !dialogue?.matches(":hover")) say(LINES[next]);
			if (next === "deep") found("night");
		}
		window.clearTimeout(clockTimer);
		clockTimer = window.setTimeout(tick, msUntilNextMinute(now()));
	};
	tick();

	// Pausing stops everything that moves on its own: the monitor, the lamps,
	// the snoring and the light on the river.
	const pause = document.querySelector<HTMLButtonElement>("[data-pause]");
	pause?.addEventListener("click", () => {
		const paused = !root.hasAttribute("data-paused");
		root.toggleAttribute("data-paused", paused);
		pause.setAttribute("aria-pressed", String(paused));
		const label = pause.querySelector("[data-pause-label]");
		if (label) label.textContent = paused ? "Play scene" : "Pause scene";
		sync();
	});
	new IntersectionObserver(([entry]) => {
		onScreen = entry?.isIntersecting ?? true;
		sync();
	}).observe(stage);
	document.addEventListener("visibilitychange", sync);
	window
		.matchMedia("(prefers-reduced-motion: reduce)")
		.addEventListener("change", sync);
	sync();

	const changeChannel = () => {
		if (incident) return;
		const program = nextProgram(monitor?.program() ?? "code");
		show(program);
		say(`The monitor now shows ${PROGRAM_LABELS[program]}.`);
		found("monitor");
	};

	const setHedi = (pose: "sleep" | "awake" | "sit") => {
		stage.dataset.hedi = pose;
	};
	const wakeHedi = (line = "*wags* Fetch, always succeeds.") => {
		window.clearTimeout(hediTimer);
		setHedi("awake");
		say(line, "Hedi");
		hediTimer = window.setTimeout(() => setHedi("sit"), reduced() ? 0 : 500);
		found("hedi");
		window.setTimeout(() => {
			if (!atEnd) {
				window.clearTimeout(hediTimer);
				setHedi("sleep");
			}
		}, 9000);
	};

	// The light on the marker spells HEDI in Morse code, then goes back to its
	// steady blink.
	let signalling = false;
	const signal = () => {
		if (signalling) return;
		signalling = true;
		found("signal");
		say("The light on the Havel blinks: .... . -.. ..");
		const beacon = stage.querySelector<HTMLElement>("[data-beacon]");
		stage.setAttribute("data-morse", "");
		const timings = morse("HEDI");
		let on = true;
		const step = (index: number) => {
			beacon?.toggleAttribute("data-on", on && index < timings.length);
			if (index >= timings.length) {
				stage.removeAttribute("data-morse");
				signalling = false;
				return;
			}
			on = !on;
			window.setTimeout(() => step(index + 1), timings[index]);
		};
		step(0);
	};

	// A failover drill: the rack goes red, the monitor raises the alarm, and a
	// few seconds later everything is green again.
	const raiseIncident = () => {
		if (incident) return;
		incident = true;
		found("incident");
		stage.setAttribute("data-incident", "");
		show("alarm");
		say("rack-2 lost power. Failing over…", "Pager");
		window.setTimeout(() => {
			stage.removeAttribute("data-incident");
			incident = false;
			show("uptime");
			say(
				"Recovered in 4.2 seconds. Postmortem: blameless. Root cause: a tail near the power strip.",
				"Pager",
			);
		}, 3200);
	};

	stage.addEventListener("click", (event) => {
		const hotspot = (event.target as HTMLElement).closest<HTMLElement>(
			"[data-hotspot]",
		);
		const name = hotspot?.dataset.hotspot;
		if (name === "monitor") changeChannel();
		if (name === "hedi") wakeHedi();
		if (name === "signal") signal();
	});

	const arrows = sequence(ARROW_CODE);
	document.addEventListener("keydown", (event) => {
		if (
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			editable(event.target)
		)
			return;
		if (arrows(event.key)) raiseIncident();
	});

	// Reading to the end wakes her up; she sits until you scroll back up.
	const end = document.querySelector("[data-end]");
	if (end)
		new IntersectionObserver(([entry]) => {
			atEnd = entry?.isIntersecting ?? false;
			if (atEnd) wakeHedi("You read all the way down. Hedi approves.");
			else if (stage.dataset.hedi === "sit") setHedi("sleep");
		}).observe(end);

	// A word for whoever opens the console.
	const consoleHedi = () => {
		wakeHedi("Someone called from the console. Hedi heard it.");
		found("console");
		return "*wags*";
	};
	Object.assign(window, { hedi: consoleHedi });
	console.log(
		"%c\n  ▄▀▀▄\n  █▄▀█▄▄▄▄\n   ▀▄█████▀█\n     █▀ █▀\n\n%cHedi is asleep. Type hedi() to wake her.\nThe source is at https://github.com/icepuma/icepuma-dev",
		"color:#ffb45a;font-family:monospace;line-height:1",
		"color:#66ccdd;font-family:monospace",
	);

	// Every secret has a public way in, linked from /secrets.
	const egg = params.get("egg");
	if (isSecret(egg)) {
		const actions: Partial<Record<SecretId, () => void>> = {
			monitor: changeChannel,
			hedi: () => wakeHedi(),
			signal,
			incident: raiseIncident,
			console: () => say("Open the developer console and type hedi()."),
		};
		window.setTimeout(() => actions[egg]?.(), 600);
	}
	updateSecretsCount();
}
