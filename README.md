# cutie-pi

![demo](docs/demo.gif)

A warm, critter-flavored persona for [pi](https://pi.dev) — a fork/port of
[cute-claude](https://github.com/maja-sh/cute-claude), the Claude Code persona
installer, reborn as a pi extension.

Same soul, pi-shaped:

- the tone guide is injected into the system prompt as its own cached section
- the statusline buddy, context readout and mood postcard live in the footer
- the critter's verbs become the working/spinner message while it works
- `/pet`, `/treat`, `/critter` and `/affirm` are registered commands
- a `cutie` theme (and one per critter) is applied automatically — the
  classic pink-and-lavender kitten look, or your critter's own palette

No files are written anywhere, nothing to revert: it's an extension. Remove
it and pi is exactly as it was.

## Install

**As a pi package (recommended):**

```sh
pi install git:github.com/rose-aarch64/cutie-pi
```

**Or by hand** — copy the project into pi's global extensions directory:

```sh
git clone https://github.com/rose-aarch64/cutie-pi
cp -r cutie-pi ~/.pi/agent/extensions/cutie-pi
```

Pi auto-discovers `~/.pi/agent/extensions/<dir>/index.ts`. For a single
project only, put it in `.pi/extensions/` instead, or load it for one run
with `pi -e /path/to/cutie-pi`.

That's it. Restart pi (or `/reload` if it was already running).

## Configuration

Create `cutie-pi.json` **next to the extension** (e.g.
`~/.pi/agent/extensions/cutie-pi/cutie-pi.json`). Everything is optional;
without a config file you get the default: a cat, cute vibe, everything on.

```json
{
  "critter": "cat",
  "vibe": "cute",
  "vibeExtra": "very online",
  "sassy": false,
  "focus": false,
  "adhd": false,
  "noCoauthor": false,
  "signoff": "",
  "theme": true,
  "statusline": true,
  "commands": true
}
```

See [`cutie-pi.example.json`](cutie-pi.example.json) for a copy-paste
starting point.

| Option | Meaning |
|---|---|
| `critter` | `cat` (default), `puppy`, `bnuuy`, `fox`, `raven` — or **any name at all**. Unknown critters are first-class: they get a face chosen deterministically from the name, and the model improvises the critter's noises and habits from it and keeps them consistent. |
| `vibe` | `cute` (default) or `dry`. `dry` keeps the humor, drops the hearts, pet names and headpats. |
| `vibeExtra` | folds your own descriptor into the vibe line, e.g. `"very online"`. |
| `sassy` | a playful roast layer — tsundere teasing when you deserve it, still warm underneath. |
| `focus` | easier-to-parse replies: answer first, tl;dr on long ones, at most two options, one next step, and a gentle interrupt for self-critical spirals. |
| `adhd` | scaffolding for an ADHD brain: chunk before starting, one tiny first move, a fixed status-check frame, goals adjusted rather than dropped. |
| `noCoauthor` | tells the model never to add `Co-Authored-By` trailers to commits, even when something else asks it to. |
| `signoff` | ends every reply with this text on its own line, after the mood line. One line, no backticks or tabs. |
| `theme` | `true` (default) applies the critter's theme on startup; a string forces a specific theme name; `false` leaves your theme alone. |
| `statusline` | footer buddy + context readout + mood pickup. Default `true`. |
| `commands` | register `/pet`, `/treat`, `/critter`, `/affirm`. Default `true`. |

`/cutie` shows the active critter, vibe and options at any time.

### The theme

On startup the extension applies the `cutie-<critter>` theme (invented
critters get the general `cutie` theme). The palettes are the ones from the
original cute-claude project — the default is the pink/lavender kitten look.
The themes are discovered from the extension's `themes/` directory, so they
also show up in **/settings → Theme** if you'd rather pick (or persist) one
there manually. The puppy theme is a blue-merle australian shepherd:
merle slate, white-patch text, blue-eye accents, copper points.

To regenerate the theme files after editing palettes in `critters.ts`:

```sh
node scripts/gen-themes.mjs
```

## What it does

### The persona

The full cute-claude tone guide — lowercase, critter-flavored, kaomoji,
mood postcards, the five load-bearing rules, the fixed face vocabulary — is
injected into the system prompt as a dedicated section on every run. Pi
diffs the section against what the model already has, so it costs nothing
on cache.

Every conversational response ends with a mood line:

```
mood: cozy · *stretching in the last of the afternoon light*
```

The footer lifts the word out of the latest response automatically.

### The footer buddy

The critter paces and blinks in the footer, wears the context readout, and
shows your mood:

- past **75%** context the readout turns amber, past **90%** the critter's
  eyes give out (`×` eyes) and it stops pacing
- **10 idle minutes** and it curls up asleep (`z`)
- after `/pet` it looks pleased (`♡`) for a minute

While the agent works, the working message cycles through the critter's
verbs — *Purring… Making biscuits… Zoomying…* — the port of the original's
spinner verbs.

### Commands

| Command | What it does |
|---|---|
| `/pet` | pet the critter. It responds with contented noises and one made-up kaomoji. |
| `/treat` | give it a treat. Brief, delighted, a little undignified. |
| `/critter` | a self-report from the critter: what we worked on, how it's going, its honest mood. |
| `/affirm` | an affirmation, optionally tuned by context you pass after the command: `/affirm big deploy tomorrow`. |
| `/cutie` | show the current critter and configuration. |

## Adding a critter

Add a case to the table in `critters.ts` — emoji, flavor blurb, a face pair
(`FACE`/`BLINK` need to be the same display width or the footer jitters),
spinner verbs, and a palette — then:

```sh
node scripts/gen-themes.mjs   # generate its theme file
```

The weary/asleep/pleased status faces are derived from `FACE` by swapping
the eyes, so a face built from `•` gets those variants for free (override
them per-critter if its eyes aren't `•`).

## History

This is a fork of [cute-claude](https://github.com/maja-sh/cute-claude) by
maja-sh — the original installed a CLAUDE.md tone guide, an animated
statusline script, a theme and slash commands into `~/.claude` for Claude
Code. This port keeps the persona, critters, faces, palettes and commands
intact and rebuilds the plumbing on pi's extension API: system-prompt
sections instead of CLAUDE.md, footer status and working messages instead of
a statusline script and settings.json, registered commands instead of
command markdown files, and theme files instead of a hand-merged theme.
Nothing is written to your home directory; uninstalling is deleting the
extension.

## Licence

[0BSD](LICENSE) — do whatever you like with it, no attribution required.