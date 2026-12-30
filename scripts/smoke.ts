/**
 * Smoke test: drives the cutie-pi extension through pi's lifecycle with a
 * mock ExtensionAPI/ctx — no model, no GPU.
 *
 *   node scripts/smoke.ts
 */

import ext from "../index.ts";

let failures = 0;
function check(name: string, cond: boolean, extra = "") {
	if (cond) console.log(`  ok  ${name}`);
	else {
		failures++;
		console.log(`FAIL  ${name} ${extra}`);
	}
}

// --- mock pi ----------------------------------------------------------------
const handlers = new Map<string, ((...args: any[]) => any)[]>();
const commands = new Map<string, any>();
const sentMessages: { text: string; opts?: any }[] = [];

const pi: any = {
	on: (name: string, fn: any) => {
		if (!handlers.has(name)) handlers.set(name, []);
		handlers.get(name)!.push(fn);
	},
	registerCommand: (name: string, def: any) => commands.set(name, def),
	sendUserMessage: (text: string, opts?: any) => sentMessages.push({ text, opts }),
};

// --- mock ctx ---------------------------------------------------------------
const statusLines: (string | undefined)[] = [];
const workingMessages: (string | undefined)[] = [];
const notifications: string[] = [];
let appliedTheme: string | undefined;

const ctx: any = {
	hasUI: true,
	isIdle: () => true,
	cwd: "/home/rose/cute-claude",
	getContextUsage: () => ({ percent: 42 }),
	ui: {
		theme: { fg: (_c: string, s: string) => s },
		setStatus: (_k: string, v: string | undefined) => statusLines.push(v),
		setWorkingMessage: (m?: string) => workingMessages.push(m),
		notify: (m: string) => notifications.push(m),
		setTheme: (t: string) => {
			appliedTheme = t;
			return { success: true };
		},
	},
};

// --- run ---------------------------------------------------------------------
ext(pi);

const fire = async (name: string, ...args: any[]) => {
	let result;
	for (const fn of handlers.get(name) ?? []) result = await fn(...args);
	return result;
};

console.log("registered commands:", [...commands.keys()].join(", "));
check("commands registered", ["pet", "treat", "critter", "affirm", "cutie"].every((c) => commands.has(c)));

await fire("session_start", {}, ctx);
check("status line rendered on session_start", statusLines.some((l) => l && l.includes("cute-claude")));

// persona section
const promptEvent: any = { systemPromptOptions: { sections: {} } };
await fire("before_agent_start", promptEvent);
const section = promptEvent.systemPromptOptions.sections["cutie-pi"];
check("persona section injected", typeof section === "string" && section.includes("how to talk to me"));
check("persona mentions default critter", section.includes("`cat`"));
check("persona has mood rules", section.includes("## mood"));

// working verbs
await fire("agent_start", {}, ctx);
check("working message set", workingMessages.some((m) => m !== undefined));

// mood pickup
await fire("message_end", {
	message: {
		role: "assistant",
		content: [{ type: "text", text: "did the thing\nmood: cozy · *curling up*" }],
	},
});
await fire("agent_settled", {}, ctx);
check("working message restored", workingMessages[workingMessages.length - 1] === undefined);

// resources_discover returns themes + applies theme
const disc: any = { type: "x" };
const res = await fire("resources_discover", disc, ctx);
check("themePaths returned", Array.isArray(res?.themePaths) && res.themePaths[0].endsWith("themes"));
// the setTimeout(0) theme application lands on the next tick
await new Promise((r) => setTimeout(r, 10));
check("theme applied", appliedTheme === "cutie-cat", `got ${appliedTheme}`);

// commands
await commands.get("pet").handler("", ctx);
check("/pet sends a message", sentMessages.length === 1 && sentMessages[0].text.includes("petting"));
await commands.get("affirm").handler("big deploy tomorrow", ctx);
check("/affirm passes context", sentMessages.length === 2 && sentMessages[1].text.includes("big deploy tomorrow"));
await commands.get("cutie").handler("", ctx);
check("/cutie notifies", notifications.some((n) => n.includes("critter")));

// status reflects mood pickup
const before = statusLines.length;
await new Promise((r) => setTimeout(r, 1200)); // let a few frame ticks pass (FRAME_MS is 900)
const latest = statusLines[statusLines.length - 1];
check("mood shows in status", latest?.includes("cozy"), `got: ${latest}`);
check("context shows in status", latest?.includes("42%"), `got: ${latest}`);

await fire("session_shutdown", {}, ctx);
check("status cleared on shutdown", statusLines[statusLines.length - 1] === undefined);

// invented critter path
console.log("\ninvented critter (dragon):");
const { resolveCritter } = await import("../critters.ts");
const d = resolveCritter("dragon", "cute");
check("dragon gets a face", d.face.length > 0 && d.blink.length > 0);
check("dragon face stable", resolveCritter("dragon", "cute").face === d.face);
console.log(`  ${d.emoji} ${d.face} / ${d.blink} / weary ${d.weary} / asleep ${d.asleep}`);

if (failures) {
	console.log(`\n${failures} failure(s)`);
	process.exit(1);
}
console.log("\nall good ♡");