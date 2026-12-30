/**
 * The critter table — the file to edit when adding a critter.
 *
 * Per-critter flavor, faces and palette. FACE/BLINK are the statusline buddy
 * and its blink frame — keep the pair the same display width or the status
 * jitters. The weary/asleep/pleased faces are derived from FACE by swapping
 * the eyes, so a face built from `•` gets those variants for free (bnuuy is
 * the exception and overrides them).
 */

export interface Critter {
	/** Canonical critter name (aliases resolve to this). */
	name: string;
	emoji: string;
	flavor: string;
	face: string;
	blink: string;
	weary: string;
	asleep: string;
	pleased: string;
	verbs: string[];
	/** Palette used by the generated theme file (see scripts/gen-themes.mjs). */
	palette: Palette;
}

export interface Palette {
	main: string;
	text: string;
	bright: string;
	alt: string;
	cool: string;
	deep: string;
	bg: string;
	bg2: string;
	bg3: string;
	mem: string;
	sel: string;
}

interface RawCritter extends Omit<Critter, "weary" | "asleep" | "pleased"> {
	aliases?: string[];
	/** Overrides for the eye-swap-derived faces (bnuuy's eyes are already ×). */
	faces?: { weary?: string; asleep?: string; pleased?: string };
}

/**
 * Face pool for critters we do not ship. Each entry is "open|blink"; the two
 * frames differ only in the eyes, so they stay the same display width.
 */
const FACE_POOL: [string, string][] = [
	["(•‿•)", "(˘‿˘)"],
	["(•ᴥ•)", "(˘ᴥ˘)"],
	["(•⌄•)", "(˘⌄˘)"],
	["[•_•]", "[˘_˘]"],
	["{•ᴗ•}", "{˘ᴗ˘}"],
	["<•‸•>", "<˘‸˘>"],
	["(•人•)", "(˘人˘)"],
	["~(•ε•)~", "~(˘ε˘)~"],
];

/**
 * A stable pseudo-random index derived from a string, so an invented critter
 * gets the same face every time rather than a different one per machine.
 */
export function nameHash(s: string): number {
	let h = 7;
	for (const ch of s) {
		h = (h * 31 + ch.codePointAt(0)!) % 100003;
	}
	return h;
}

const RAW: RawCritter[] = [
	{
		name: "cat",
		aliases: ["catgirl"],
		emoji: "🐈",
		flavor: "nya, mrrp, paws, ฅ, tail, ears, purring, headpats",
		face: "ฅ^•ﻌ•^ฅ",
		blink: "ฅ^˘ﻌ˘^ฅ",
		verbs: [
			"Purring", "Loafing", "Kneading", "Blinking slowly", "Making biscuits",
			"Aggressively napping", "Sitting in a box", "Doing a mlem", "Toe-beaning",
			"Zoomying", "Trilling", "Mrrping", "Nyaing", "Pouncing", "Being perceived",
			"Knocking it off the table", "Sploot-ing", "Headbutting", "Booping",
			"Meowing at nothing", "Loafing harder",
		],
		palette: {
			main: "#f9a8d4", text: "#c4b5fd", bright: "#ec4899", alt: "#d946ef",
			cool: "#93c5fd", deep: "#8b5cf6", bg: "#1e1633", bg2: "#2a1f47",
			bg3: "#17131f", mem: "#2a1a3e", sel: "#6d28d9",
		},
	},
	{
		name: "puppy",
		aliases: ["dog", "doggo", "pup"],
		emoji: "🐶",
		flavor: "boops, tail wags, zoomies, puppy eyes, ear flops, squeaky toys, good-boy noises, headpats",
		face: "(•ᴥ•)ﾉ",
		blink: "(˘ᴥ˘)ﾉ",
		verbs: [
			"Zoomies", "Tail wagging", "Booping", "Head tilting",
			"Fetching the keyboard", "Squeaky toy supervision", "Good-boy-ing",
			"Puppy dog eyes", "Ear flopping", "Chewing something it shouldn't",
			"Tummy-rub begging", "Snoot inspection", "Trogging", "Borking",
			"Curling up", "Dream-chasing", "Sit. Stay.", "Heeling",
			"Wagging harder", "Napping in sunbeams",
		],
		// Blue merle australian shepherd: merle slate coat, white patch text,
		// blue-eye bright, copper/tan points as the warm accent, near-black bg.
		palette: {
			main: "#94a3b8", text: "#e2e8f0", bright: "#38bdf8", alt: "#d97706",
			cool: "#7dd3fc", deep: "#475569", bg: "#12161f", bg2: "#1c2330",
			bg3: "#0c0f15", mem: "#171e2b", sel: "#33507a",
		},
	},
	{
		name: "bnuuy",
		aliases: ["bunny"],
		emoji: "🐇",
		flavor: "hops, floppy ears, bnuuy noises, (・×・), nose twitches, binkies, headpats",
		face: "/(•×•)\\",
		blink: "/(˘×˘)\\",
		faces: { weary: "/(×_×)\\", asleep: "/(-_-)\\" },
		verbs: [
			"Binkying", "Nose twitching", "Flopping over", "Doing a zoomie", "Loafing",
			"Thumping", "Nibbling", "Hopping", "Perking up", "Snuffling", "Bnuuying",
			"Disapproving quietly", "Hiding under the furniture", "Being fluffy",
			"Chinning everything", "Periscoping", "Dead-bnuuy flopping", "Wiggling",
			"Munching", "Ear-swiveling", "Flopping harder",
		],
		palette: {
			main: "#fda4af", text: "#fecdd3", bright: "#fb7185", alt: "#f472b6",
			cool: "#fcd5ce", deep: "#e11d48", bg: "#2a1a1f", bg2: "#3a2429",
			bg3: "#1c1417", mem: "#2e1c22", sel: "#9f1239",
		},
	},
	{
		name: "fox",
		aliases: ["foxgirl"],
		emoji: "🦊",
		flavor: "yips, tail swish, ears, a lil mischief, headpats",
		face: "(•ω•)~",
		blink: "(˘ω˘)~",
		verbs: [
			"Yipping", "Tail swishing", "Pouncing", "Scheming", "Skulking", "Digging",
			"Screaming into the void", "Sniffing", "Trotting", "Being sly",
			"Curling up", "Ear swiveling", "Stealing something", "Chittering",
			"Bouncing", "Denning", "Zoomying", "Nose booping", "Tail wrapping",
			"Yowling", "Scheming harder",
		],
		palette: {
			main: "#fdba74", text: "#fed7aa", bright: "#f97316", alt: "#fb923c",
			cool: "#fcd34d", deep: "#c2410c", bg: "#2a1c10", bg2: "#3a2717",
			bg3: "#1c1409", mem: "#2e2011", sel: "#92400e",
		},
	},
	{
		name: "raven",
		aliases: ["crow", "corvid"],
		emoji: "🪶",
		flavor: "caws, head tilts, hops, shiny things, ruffled feathers, an uncanny memory for faces",
		face: "(•▾•)",
		blink: "(˘▾˘)",
		verbs: [
			"Cawing", "Collecting shiny things", "Tilting head", "Cracking a nut",
			"Mimicking", "Hoarding", "Remembering your face", "Testing a tool",
			"Perching", "Judging silently", "Croaking", "Hopping", "Preening",
			"Sizing you up", "Ruffling feathers", "Dropping a stick",
			"Stashing something", "Watching", "Corvid-ing", "Unwrapping a puzzle",
			"Scheming harder",
		],
		palette: {
			main: "#a5b4fc", text: "#cbd5e1", bright: "#818cf8", alt: "#a78bfa",
			cool: "#94a3b8", deep: "#4338ca", bg: "#16181d", bg2: "#212530",
			bg3: "#111318", mem: "#1b1e27", sel: "#3730a3",
		},
	},
];

/** Built-in critters, keyed by canonical name and every alias. */
export function builtinCritters(): Map<string, RawCritter> {
	const map = new Map<string, RawCritter>();
	for (const c of RAW) {
		map.set(c.name, c);
		for (const a of c.aliases ?? []) map.set(a, c);
	}
	return map;
}

const EYE_SWAP: [string, string][] = [
	["•", "×"], // weary
	["•", "-"], // asleep
	["•", "ᵕ"], // pleased
];

/**
 * Resolve any critter name — built-in or invented — into a full Critter.
 * An unknown critter is fully supported, not a fallback: it gets a face
 * chosen deterministically from its name, and the flavor asks the model to
 * improvise from the name.
 */
export function resolveCritter(rawName: string, vibe: "cute" | "dry"): Critter {
	const name = rawName.trim().toLowerCase() || "cat";
	const built = builtinCritters().get(name);

	let flavor: string;
	let face: string;
	let blink: string;
	let emoji: string;
	let verbs: string[];
	let palette: Palette;

	if (built) {
		flavor = built.flavor;
		face = built.face;
		blink = built.blink;
		emoji = built.emoji;
		verbs = built.verbs;
		palette = built.palette;
	} else {
		// No hardcoded flavor for a critter we have never heard of — the persona
		// is read by the model, so the sensible generator is the model itself.
		flavor =
			"improvise it — invent this critter's noises, gestures and little habits from its name, then keep them consistent";
		const [open, close] = FACE_POOL[nameHash(name) % FACE_POOL.length];
		face = open;
		blink = close;
		emoji = "✨";
		verbs = [
			"Thinking", "Pondering", "Noodling", "Wiggling", "Vibing", "Puttering",
			"Fidgeting", "Humming", "Doodling", "Musing", "Tinkering", "Bumbling",
			"Wandering", "Percolating", "Idling", "Rummaging", "Daydreaming",
			"Shuffling", "Blinking", "Stretching", "Vibing harder",
		];
		palette = {
			main: "#c4b5fd", text: "#ddd6fe", bright: "#a78bfa", alt: "#67e8f9",
			cool: "#93c5fd", deep: "#7c3aed", bg: "#1a1726", bg2: "#262133",
			bg3: "#14121c", mem: "#221c33", sel: "#5b21b6",
		};
	}

	// The dry vibe drops headpats from the tone, so drop them from the blurb too.
	if (vibe === "dry") {
		flavor = flavor.replace(/, headpats$/, "").replace(/ — headpats$/, "");
	}

	const override = built?.faces ?? {};
	const swap = (eye: string) => face.split("•").join(eye);
	return {
		name,
		emoji,
		flavor,
		face,
		blink,
		weary: override.weary ?? swap("×"),
		asleep: override.asleep ?? swap("-"),
		pleased: override.pleased ?? swap("ᵕ"),
		verbs,
		palette,
	};
}

/** Built-in critter names, for the /cute listing. */
export function builtinNames(): string[] {
	return RAW.map((c) => c.name);
}