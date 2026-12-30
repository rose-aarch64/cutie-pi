# agent.md — guidance for coding agents

## What this project is

cutie-pi is a persona extension for [pi](https://pi.dev), ported from
[cute-claude](https://github.com/maja-sh/cute-claude). It injects a tone guide
into the system prompt, renders an animated critter buddy in the footer,
registers slash commands (`/pet`, `/treat`, `/critter`, `/affirm`, `/cutie`),
and ships theme JSON files. It is installed as a pi extension or package;
nothing is ever written to the user's home directory.

There is no build step. Everything is plain TypeScript / ESM run directly.

## Layout

| Path | Role |
|---|---|
| `index.ts` | The extension entry point (default export). Config loading, lifecycle handlers, statusline, commands, theme discovery. |
| `persona.ts` | Builds the persona/system-prompt section text from the critter + options. |
| `critters.ts` | The critter table: built-in critters, aliases, faces, spinner verbs, palettes, and `resolveCritter` (including deterministic face selection for invented critters). |
| `themes/` | Generated theme JSON files (`cutie.json` plus one `cutie-<critter>.json` per built-in). **Generated — do not hand-edit.** |
| `scripts/gen-themes.mjs` | Regenerates `themes/` from the palettes in `critters.ts`. |
| `scripts/smoke.ts` | Lifecycle smoke test with a mock ExtensionAPI/ctx. No model needed. |
| `cutie-pi.example.json` | Documented config starting point. `cutie-pi.json` (the real config, next to the extension) is gitignored. |

## Running tests

```sh
node scripts/smoke.ts
```

Requires Node with native TypeScript type stripping (Node 23.6+; developed on
Node 24). The smoke test drives the full lifecycle — session start, persona
injection, working verbs, mood pickup, theme application, commands, shutdown —
against mocks, and exits non-zero on failure. Run it after any change to
`index.ts`, `persona.ts`, or `critters.ts`.

## Regenerating themes

After editing palettes in `critters.ts` **or** `scripts/gen-themes.mjs`
(they hold parallel copies of the palette data — update both):

```sh
node scripts/gen-themes.mjs
```

Commit the regenerated `themes/*.json` alongside the source change.

## Critical invariants

- **Face display width.** `FACE` and `BLINK` (and every face variant) must
  have the same display width, or the footer buddy jitters. Faces for
  invented critters come from `FACE_POOL` in `critters.ts` for this reason.
  The weary/asleep/pleased faces are derived by swapping eyes, so faces built
  from `•` get variants for free; non-`•` eyes (e.g. bnuuy's `×`) override
  them via the `faces` field.
- **Pacing width.** The footer buddy drifts right toward the directory name
  (`PACE` in `index.ts`), but leading + trailing padding must always sum to
  `PACE_MAX` so the total rendered width is constant — nothing after the
  buddy may ever shift sideways. The padding must be braille blank
  (`\u2800`, category So): pi's footer collapses runs of ASCII spaces and
  trims whitespace from both ends of status lines, so regular spaces *and*
  non-breaking spaces get eaten on some frames and shove the text.
- **System-prompt caching.** The persona is injected as a dedicated
  `before_agent_start` section (`sections["cutie-pi"]`), never folded into
  other prompt text — pi diffs sections to preserve cache hits. Keep the
  persona text deterministic for a given config.
- **Config tolerance.** `loadConfig` must keep treating a missing or malformed
  `cutie-pi.json` as `{}` — every option is optional and the extension must
  work with no config file at all (defaults: cat, cute, everything on).
- **UI guards.** All `ctx.ui` calls must respect `ctx.hasUI` and be safe if
  the session is torn down mid-tick (see the try/catch in `tick`).
- **Uninstallability.** The extension must never write files or touch state
  outside pi; uninstalling means deleting the directory.

## Style

- Tabs for indentation, double quotes, semicolons — match the existing code.
- `"type": "module"` ESM; relative imports use explicit `.ts` extensions.
- pi types come from `@earendil-works/pi-coding-agent` (type-only import).
- Comments explain *why*, in prose, in the existing voice. Public-facing
  strings and code stay professional — the cuteness lives in the persona text
  produced for the user, not in the source.

## Things that will trip you up

- `resources_discover` returns theme paths and applies the theme via a
  `setTimeout(0)` — the theme must allied land *after* pi registers the
  returned paths. Don't "simplify" this to a synchronous call.
- The mood word is lifted from assistant replies with a regex
  (`mood: <word>`) in `message_end`; the footer reads it from there. Keep the
  regex and the persona's mood-line format in sync.
- `/pet` etc. deliver via `pi.sendUserMessage`, choosing `followUp` when the
  agent is busy. Commands are prompt-injectors, not logic.
- Invented critters (any name not in the table) are first-class: they get a
  face chosen deterministically via `nameHash` and the general `cutie` theme.
  Don't reject unknown names.
- `git log` history mixes this repo with its cute-claude upstream; the port
  commit is `22ceb8b`.