/**
 * Generates the theme JSON files in themes/ from the critter palettes.
 *
 *   node scripts/gen-themes.mjs
 *
 * Each built-in critter gets a `cutie-<name>` theme; `cutie.json` is the
 * general theme (the classic cat palette — what cute-claude looked like).
 * Regenerate after editing palettes in critters.ts, then /reload in pi.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// Mirrors the palettes in critters.ts (kept as plain data so this script has
// no build step of its own).
const PALETTES = {
	cutie: {
		main: "#f9a8d4", text: "#c4b5fd", bright: "#ec4899", alt: "#d946ef",
		cool: "#93c5fd", deep: "#8b5cf6", bg: "#1e1633", bg2: "#2a1f47",
		bg3: "#17131f", mem: "#2a1a3e", sel: "#6d28d9",
	},
	"cutie-cat": {
		main: "#f9a8d4", text: "#c4b5fd", bright: "#ec4899", alt: "#d946ef",
		cool: "#93c5fd", deep: "#8b5cf6", bg: "#1e1633", bg2: "#2a1f47",
		bg3: "#17131f", mem: "#2a1a3e", sel: "#6d28d9",
	},
	"cutie-puppy": {
		// Blue merle australian shepherd, softened.
		main: "#93add0", text: "#e8ebf1", bright: "#74c3f2", alt: "#cf9c6b",
		cool: "#a6d7f2", deep: "#47607e", bg: "#141c2c", bg2: "#1e2a3e",
		bg3: "#0d121e", mem: "#1a2434", sel: "#3c6899",
	},
	"cutie-bnuuy": {
		main: "#fda4af", text: "#fecdd3", bright: "#fb7185", alt: "#f472b6",
		cool: "#fcd5ce", deep: "#e11d48", bg: "#2a1a1f", bg2: "#3a2429",
		bg3: "#1c1417", mem: "#2e1c22", sel: "#9f1239",
	},
	"cutie-fox": {
		main: "#fdba74", text: "#fed7aa", bright: "#f97316", alt: "#fb923c",
		cool: "#fcd34d", deep: "#c2410c", bg: "#2a1c10", bg2: "#3a2717",
		bg3: "#1c1409", mem: "#2e2011", sel: "#92400e",
	},
	"cutie-raven": {
		main: "#a5b4fc", text: "#cbd5e1", bright: "#818cf8", alt: "#a78bfa",
		cool: "#94a3b8", deep: "#4338ca", bg: "#16181d", bg2: "#212530",
		bg3: "#111318", mem: "#1b1e27", sel: "#3730a3",
	},
};

// Fixed role colors kept from the original cute-claude theme.
const SUCCESS = "#86efac";
const ERROR = "#f87171";
const WARNING = "#fcd34d";

function hex(h) {
	const s = h.replace("#", "");
	return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
}

function toHex(rgb) {
	return "#" + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
}

/** Mix two hex colors; k=0 gives a, k=1 gives b. */
function mix(a, b, k) {
	const [ra, ga, ba] = hex(a);
	const [rb, gb, bb] = hex(b);
	return toHex([ra + (rb - ra) * k, ga + (gb - ga) * k, ba + (bb - ba) * k]);
}

function buildTheme(name, p) {
	const dim = mix(p.text, p.bg, 0.62);
	const muted = mix(p.text, p.bg, 0.38);
	return {
		$schema: "https://pi.dev/schemas/theme.schema.json",
		name,
		appearance: "dark",
		vars: {
			text: p.text,
			muted,
			dim,
			main: p.main,
			bright: p.bright,
			alt: p.alt,
			cool: p.cool,
			deep: p.deep,
			bg: p.bg,
			bg2: p.bg2,
			bg3: p.bg3,
			sel: p.sel,
		},
		colors: {
			accent: "main",
			border: mix(p.deep, p.bg, 0.45),
			borderAccent: "alt",
			borderMuted: dim,
			success: SUCCESS,
			error: ERROR,
			warning: WARNING,
			muted: "muted",
			dim: "dim",
			text: "text",
			thinkingText: mix(p.text, p.bg, 0.28),
			selectedBg: "sel",
			scrollbarTrack: mix(p.bg2, p.bg, 0.5),
			scrollbarThumb: p.deep,
			searchMatchBg: mix(WARNING, p.bg, 0.78),
			searchMatchText: "text",
			userMessageBg: p.bg,
			userMessageText: "text",
			customMessageBg: p.bg2,
			customMessageText: "muted",
			customMessageLabel: "bright",
			toolPendingBg: p.bg2,
			toolSuccessBg: mix(SUCCESS, p.bg, 0.82),
			toolErrorBg: mix(ERROR, p.bg, 0.8),
			toolTitle: "text",
			toolOutput: "muted",
			mdHeading: "bright",
			mdLink: "cool",
			mdLinkUrl: "dim",
			mdCode: "alt",
			mdCodeBlock: mix(SUCCESS, p.bg, 0.85),
			mdCodeBlockBorder: mix(p.deep, p.bg, 0.45),
			mdQuote: "muted",
			mdQuoteBorder: "alt",
			mdHr: mix(p.deep, p.bg, 0.45),
			mdListBullet: "bright",
			toolDiffAdded: SUCCESS,
			toolDiffRemoved: ERROR,
			toolDiffContext: "muted",
			syntaxComment: "dim",
			syntaxKeyword: "cool",
			syntaxFunction: "main",
			syntaxVariable: "text",
			syntaxString: mix(SUCCESS, p.bg, 0.7),
			syntaxNumber: SUCCESS,
			syntaxType: "alt",
			syntaxOperator: "bright",
			syntaxPunctuation: "muted",
			thinkingOff: "dim",
			thinkingMinimal: "muted",
			thinkingLow: mix(muted, "text" in p ? p.text : p.text, 0.4),
			thinkingMedium: mix(muted, p.text, 0.7),
			thinkingHigh: "main",
			thinkingXhigh: "bright",
			thinkingMax: "alt",
			bashMode: SUCCESS,
		},
		export: {
			pageBg: p.bg3,
			cardBg: p.bg,
			infoBg: p.bg2,
		},
	};
}

const themesDir = path.join(ROOT, "themes");
fs.mkdirSync(themesDir, { recursive: true });
for (const [name, palette] of Object.entries(PALETTES)) {
	const theme = buildTheme(name, palette);
	const out = path.join(themesDir, `${name}.json`);
	fs.writeFileSync(out, JSON.stringify(theme, null, "\t") + "\n");
	console.log(`wrote ${path.relative(ROOT, out)}`);
}