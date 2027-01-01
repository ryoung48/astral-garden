# AGENTS.md

NEVER git stash without asking for permission first.

Before running any script, test, benchmark or diagnostic, tell the user its estimated run time (and what the estimate is based on), so a hung process is easy to spot.

Do not write doc comments. The code should speak for itself. If you see verbose doc strings, please remove them.

Unless the user explicitly asks for backwards compatibility, never preserve or optimize for backwards compatibility.

Always check for duplicated logic before adding new code. Reuse or extract shared logic instead of copying behavior into another file.

Avoid barrel files. Import from the concrete module you need instead of adding or expanding `index.ts` re-export layers. This applies to a single stray `export {...} from "./x"` / `export type {...} from "./y"` statement mixed into an otherwise-real file too, not just a whole pass-through file.

# Layout

- `src/model`: world model and business logic, one folder per domain. No React.
- `src/ui`: React UI. Reads from the model; the model never imports from it.
- `src/ui/components`: shared primitives and composites.
- `src/shared`: generic helpers (`math`, `array`, `text`, …) with no domain knowledge.

# Module conventions (src/model)

- **A domain is a distinct noun/concept** in the world model (`Cell`, `Province`, `Nation`) with its own shape + operations — or a layer that plays the same structural role (`shapers`, `hooks`, `utilities`).
- **One UPPERCASE namespace object per domain** (`NATION`, `PROVINCE`, `CELL`) as its public API — not free functions, not a class.
- **A folder that only groups unrelated domains (e.g. `celestial/` holding `star`, `moons`, `system`) is a category, not a domain.** Don't give it its own namespace object — a wrapper like `CELESTIAL` with no operations of its own, just delegating to `STAR`/`MOON`/`SYSTEM`, is a sign the folder should stay a plain directory. Give each real sub-domain inside it its own namespace object and its own barrel; don't collapse them behind one mega-barrel at the category folder's `index.ts`, since that's what invites everyone to reach past it into internals instead.
- **`types.ts` = shape, `index.ts` = behavior.** Import types from the concrete `types.ts` module; barrels must not export types. Never inline a type into its logic file just because only one file uses it — even a single-consumer type belongs in a `types.ts`. A flat top-level file in a domain folder (other than `index.ts`/`types.ts`) belongs in its own `<name>/{index.ts,types.ts}` submodule — promote it rather than breaking the split.
- **Runtime barrel-only.** Import runtime APIs from a folder's `index.ts`, never reach into its internals. Type-only imports intentionally point to the concrete `types.ts` module because barrels do not include types.
- **The barrel is the entry point, not a pass-through.** `index.ts` should export the domain's namespace object, not just re-export free functions/constants pulled in from sibling files with no namespace wrapping them — that's a re-export shim, not an API, whether it's the whole file or one stray statement in it. A file that's only `export { X } from "./a"` / `export type { Y } from "./b"` lines is the smell: either the sub-folder isn't a real sub-domain and should collapse into its parent, or its runtime exports need wrapping in a namespace object. Either way, redirect every consumer to the concrete module — never leave the re-export in place.
- **Export the namespace object only, never its members destructured out alongside it.** Don't add `export const { fn1, fn2 } = DOMAIN` next to `export const DOMAIN = {...}` — callers use `DOMAIN.fn1`. A namespace's public surface should only include functions outside callers actually call — if nothing outside the domain calls a method, don't export it at all (keep it un-exported or `_`-prefixed private).
- **`_`-prefixed methods are private.** Don't call them from outside their namespace object; do not export them at all.
- **Nest sub-folders only for real sub-domains** (own types + operations worth a barrel), not for arbitrary depth. A type used by exactly one file counts as that file owning a real sub-domain: if that file is not the domain's `index.ts` entry point, promote it to its own `<name>/{index.ts,types.ts}` submodule instead of leaving the type in the parent `types.ts` or inlining it. 
- **Split a domain once its `index.ts` mixes multiple sub-concerns or grows past ~250-500 lines** (e.g. `cells` → `geography`/`navigation`/`weather`). When splitting: extract each sub-concern into its own `sub-folder/{index.ts,types.ts}`, keep the parent namespace object as the entry point, and have the parent re-export or delegate to the sub-domain's namespace object rather than inlining its logic.
- **Reusable logic that isn't specific to the domain doesn't belong in a domain file** — move it to the most specific existing `shared/*` sub-module (`math`, `array`, `text`, …), or create a new specific one. Avoid dumping it into a catch-all/generic file.


# Data conventions

- All data must be stored in typed arrays.

# UI conventions

- The look and feel is futuristic Swiss label.
- Keep business logic out of React components.
- All heavy work must be done in workers.
- Whenever a stat is presented, it must have a tooltip that contains all of its inputs and modifiers.
- Use shared design tokens for every visual value (color, spacing, radius, shadow, typography). No hardcoded or ad hoc values; if a token is missing, add it, named for its meaning rather than for one page.
- Build from shared primitives, then shared composites, then feature wrappers. Extend these instead of copying markup; anything needed more than once, or affecting more than one surface, belongs in shared code.
- Keep component APIs small, predictable and composable.
- Keep hierarchy, interaction patterns and states (loading, empty, error, disabled, success) consistent across screens.
- Favor clarity: readable labels, obvious states, accessible targets, no visual noise.
- Format and convert every displayed unit through shared helpers, never in feature files.
