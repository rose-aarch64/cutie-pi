/**
 * cutie-pi — a warm, critter-flavored persona for pi.
 *
 * A pi-extension port of cute-claude: the tone guide is injected into the
 * system prompt as a dedicated section, the statusline buddy and critter
 * spinner verbs live in the footer / working message, the slash commands
 * (/pet, /treat, /critter, /affirm) are registered commands, and the themes
 * ship as theme JSON files discovered from this directory.
 *
 * Configure via cutie-pi.json next to this file (see cutie-pi.example.json).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { builtinNames, resolveCritter, type Critter } from "./critters.ts";
import { buildPersona } from "./persona.ts";

const EXT_DIR = path.dirname(fileURLToPath(import.meta.url));
const STATUS_KEY = "cutie-pi";
const NAP_AFTER_MS = 10 * 60 * 1000; // nap face after 10 idle minutes, like the original statusline
const PETTED_MS = 60 * 1000; // pleased face lasts a minute after /pet
const FRAME_MS = 900; // buddy blink tick — gentle, not twitchy
const VERB_MS = 4000; // critter verb cycle while working

export interface CutieConfig {
	critter?: string;
	vibe?: "cute" | "dry";
	vibeExtra?: string;
	sassy?: boolean;
	focus?: boolean;
	adhd?: boolean;
	noCoauthor?: boolean;
	signoff?: string;
	/** Apply the critter's theme on startup. Default true; a string forces a theme name. */
	theme?: boolean | string;
	/** Footer buddy + context readout + mood. Default true. */
	statusline?: boolean;
	/** Register /pet, /treat, /critter, /affirm. Default true. */
	commands?: boolean;
}

function loadConfig(): CutieConfig {
	try {
		const raw = fs.readFileSync(path.join(EXT_DIR, "cutie-pi.json"), "utf8");
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === "object" ? (parsed as CutieConfig) : {};
	} catch {
		return {};
	}
}

/** Twinkle shimmer (constellation-coded), like the original statusline. */
const TWINKLE = ["⋆", "✧", "✦", "✧"];
/** Slow drift: the buddy leans right toward the directory name — blinking at
 *  the far end, like a little kiss — then leans back. Lead + trail padding
 *  always sums to PACE_MAX, so the total width is constant and nothing after
 *  the buddy ever moves. The padding uses braille blank (U+2800): pi's footer
 *  collapses ASCII space runs and trims whitespace from the ends of status
 *  lines, which would eat regular or non-breaking spaces on some frames and
 *  shove the text sideways. U+2800 is category So (not whitespace), renders
 *  as one blank cell, and survives both. */
const PACE = [0, 1, 2, 1];
const PACE_MAX = 2;
const PACE_PAD = "\u2800";

interface Mood {
	word: string;
}

export default function (pi: ExtensionAPI) {
	const config = loadConfig();
	const vibe = config.vibe === "dry" ? "dry" : "cute";
	const critter: Critter = resolveCritter(config.critter ?? "cat", vibe);

	const signoff =
		typeof config.signoff === "string" &&
		!/[` \t]/.test(config.signoff) &&
		!config.signoff.includes("\n")
			? config.signoff
			: undefined;

	const persona = buildPersona({
		critter,
		vibe,
		vibeExtra: config.vibeExtra,
		sassy: config.sassy,
		focus: config.focus,
		adhd: config.adhd,
		noCoauthor: config.noCoauthor,
		signoff,
	});

	// --- statusline state ---------------------------------------------------
	const mood: Mood = { word: "" };
	let pettedUntil = 0;
	let busy = false; // the model is thinking / the agent is running
	let lastActivity = Date.now();
	let frame = 0;
	let frameTimer: ReturnType<typeof setInterval> | null = null;
	let verbTimer: ReturnType<typeof setInterval> | null = null;
	let verbIndex = Math.floor(Math.random() * critter.verbs.length);

	function clearTimers() {
		if (frameTimer) clearInterval(frameTimer);
		frameTimer = null;
		if (verbTimer) clearInterval(verbTimer);
		verbTimer = null;
	}

	function renderStatus(ctx: ExtensionContext) {
		const t = ctx.ui.theme;
		const f = frame % 4;

		const now = Date.now();
		const petted = now < pettedUntil;
		// Naps only while everything is quiet — a thinking model keeps its eyes
		// open no matter how long the turn runs.
		const napping = !petted && !busy && now - lastActivity >= NAP_AFTER_MS;
		const pct = ctx.getContextUsage()?.percent ?? null;

		let face = [critter.face, critter.face, critter.blink, critter.face][f];
		let sparkle = TWINKLE[f];

		if (petted) {
			face = critter.pleased;
			sparkle = "♡";
		} else if (napping) {
			face = critter.asleep;
			sparkle = "z";
		} else if (pct !== null && pct >= 90) {
			// Past 90% the buddy stops pacing and its eyes give out.
			face = critter.weary;
		}

		// Napping is dead-still: no pacing lean, no blink cycle — the buddy just
		// sits there with its eyes closed. Padding centers it so the width
		// matches the walking frames exactly.
		const lead = napping ? PACE_PAD : PACE_PAD.repeat(PACE[f]);
		const trail = napping ? PACE_PAD : PACE_PAD.repeat(PACE_MAX - PACE[f]);
		const buddy = t.fg("accent", `${lead}${face}${trail}`);

		const dir = path.basename(ctx.cwd) || "~";
		let line = `${buddy} ${t.fg("muted", dir)}`;

		if (pct !== null) {
			const ctxColor =
				pct >= 90 ? "error" : pct >= 75 ? "warning" : "success";
			line += ` ${t.fg("dim", "·")} ${t.fg(ctxColor, `${Math.round(pct)}%`)}`;
		}

		// The mood postcard: lifted out of the latest assistant message. If it
		// is missing (fresh session, or a slash-command turn) the segment just
		// does not render.
		if (mood.word) {
			line += ` ${t.fg("dim", "·")} ${t.fg("mdHeading", mood.word)}`;
		}

		line += ` ${t.fg("accent", `${sparkle}♡`)}`;
		ctx.ui.setStatus(STATUS_KEY, line);
	}

	function tick() {
		frame++;
		try {
			// The context may be gone if the session ended between ticks.
			renderStatus(currentCtx!);
		} catch {
			/* session torn down mid-tick; shutdown clears the timer */
		}
	}

	// --- lifecycle ----------------------------------------------------------
	let currentCtx: ExtensionContext | undefined;

	pi.on("session_start", async (_event, ctx) => {
		currentCtx = ctx;
		lastActivity = Date.now();
		mood.word = "";
		pettedUntil = 0;
		busy = false;
		clearTimers();
		if (!ctx.hasUI || config.statusline === false) return;
		renderStatus(ctx);
		frameTimer = setInterval(tick, FRAME_MS);
	});

	pi.on("session_shutdown", async (_event, ctx) => {
		clearTimers();
		currentCtx = undefined;
		if (ctx.hasUI) {
			ctx.ui.setStatus(STATUS_KEY, undefined);
			ctx.ui.setWorkingMessage(); // restore the default spinner
		}
	});

	// --- persona ------------------------------------------------------------
	pi.on("before_agent_start", (event) => {
		// A dedicated system-prompt section: pi diffs sections against what the
		// model already has and patches only what changed, keeping the cache.
		event.systemPromptOptions.sections["cutie-pi"] = persona;
	});

	// --- activity / mood tracking -------------------------------------------
	pi.on("input", async (event, ctx) => {
		lastActivity = Date.now();
		if (event.source === "interactive" || event.source === "extension") {
			// A fresh user prompt ends the petted glow, like the original's
			// transcript-tail pickup expiring as the conversation moves on.
			pettedUntil = 0;
		}
		void ctx;
	});

	pi.on("agent_start", async (_event, ctx) => {
		busy = true;
		lastActivity = Date.now();
		if (!ctx.hasUI || config.statusline === false) return;
		// Critter-flavored spinner verbs, the port of settings.json spinnerVerbs.
		if (verbTimer) clearInterval(verbTimer);
		const nextVerb = () => {
			verbIndex = (verbIndex + 1) % critter.verbs.length;
			ctx.ui.setWorkingMessage(`${critter.verbs[verbIndex]}…`);
		};
		nextVerb();
		verbTimer = setInterval(nextVerb, VERB_MS);
	});

	pi.on("agent_settled", async (_event, ctx) => {
		busy = false;
		if (verbTimer) clearInterval(verbTimer);
		verbTimer = null;
		if (ctx.hasUI) ctx.ui.setWorkingMessage();
	});

	pi.on("message_end", async (event) => {
		if (event.message.role !== "assistant") return;
		const text = event.message.content
			.filter((b): b is { type: "text"; text: string } => b.type === "text")
			.map((b) => b.text)
			.join("\n");
		const matches = [...text.matchAll(/mood:\s*([a-z][a-z-]{0,30})/g)];
		if (matches.length > 0) mood.word = matches[matches.length - 1][1];
	});

	// --- themes ---------------------------------------------------------------
	pi.on("resources_discover", async (_event, ctx) => {
		const themePaths = [path.join(EXT_DIR, "themes")];
		// Apply the critter's theme once pi has had a chance to register the
		// paths we just returned. A custom (invented) critter has no theme of
		// its own, so it gets the general one.
		const themeName =
			typeof config.theme === "string"
				? config.theme
				: builtinNames().includes(critter.name)
					? `cutie-${critter.name}`
					: "cutie";
		if (config.theme !== false && ctx.hasUI) {
			setTimeout(() => {
				try {
					const result = ctx.ui.setTheme(themeName);
					if (!result.success) {
						ctx.ui.notify(
							`cutie-pi: could not apply theme '${themeName}' (${result.error ?? "unknown"}). Pick it under /settings → Theme.`,
							"warning",
						);
					}
				} catch {
					/* TUI already gone */
				}
			}, 0);
		}
		return { themePaths };
	});

	// --- slash commands ---------------------------------------------------------
	const critterName = critter.name;

	const commandPrompts: Record<string, (args: string) => string> = {
		pet: () =>
			`I am petting you. Respond with nothing but contented ${critterName} noises and one face you make up on the spot — an emoticon or, if you really want it, a kaomoji. No work, no questions, no offering to help, no summary of what we were doing. Two lines at the very most.`,
		treat: () =>
			`I have given you a treat. React in character as a ${critterName} receiving it — brief, delighted, a little undignified. Then go back to whatever we were doing without being asked, in one short line.`,
		critter: () =>
			`Report on yourself as the ${critterName}, in character and in five lines or fewer: what we have actually worked on this session, how it is going, and your current mood about it. Be honest rather than reassuring — if this session has been a slog, say so. No task list, no offers of help, no next steps.`,
		affirm: (args) =>
			`I want an affirmation. Improvise fresh — no canned lines, no reused phrasing. Deliver it in character as a ${critterName}: noises, gestures, a little tenderness.` +
			(args.trim()
				? ` Context for the affirmation: ${args.trim()}. Let it shift the tone — celebration for a win, comfort for a hard moment, courage before something scary.`
				: " I gave no context, so it is pure warmth with no reason attached.") +
			" Two or three lines. No advice, no fixing — just warmth. Chat only; do not touch files or tasks.",
	};

	if (config.commands !== false) {
		for (const [name, prompt] of Object.entries(commandPrompts)) {
			pi.registerCommand(name, {
				description:
					name === "pet"
						? `pet the ${critterName}`
						: name === "treat"
							? `give the ${critterName} a treat`
							: name === "critter"
								? `how the ${critterName} is doing`
								: `a little affirmation from the ${critterName}`,
				handler: async (args, ctx) => {
					if (name === "pet") pettedUntil = Date.now() + PETTED_MS;
					const text = prompt(args);
					if (ctx.isIdle()) {
						pi.sendUserMessage(text);
					} else {
						pi.sendUserMessage(text, { deliverAs: "followUp" });
					}
				},
			});
		}
	}

	pi.registerCommand("cutie", {
		description: "show the cutie-pi critter and options",
		handler: async (_args, ctx) => {
			const lines = [
				`critter: ${critter.name} ${critter.emoji}  face ${critter.face}`,
				`vibe: ${vibe}${config.sassy ? " + sass" : ""}${config.focus ? " + focus" : ""}${config.adhd ? " + adhd" : ""}${config.noCoauthor ? " + no-coauthor" : ""}${signoff ? ` + signoff "${signoff}"` : ""}`,
				`built-ins: ${builtinNames().join(", ")} — or set any name in cutie-pi.json; the flavor gets improvised from it`,
				`configure: cutie-pi.json next to the extension (see cutie-pi.example.json)`,
			];
			ctx.ui.notify(lines.join("\n"), "info");
		},
	});
}