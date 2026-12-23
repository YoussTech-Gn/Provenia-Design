# Provenia 5: upgrade plan

Status: PROPOSED, awaiting maintainer approval. Nothing here is implemented. Base: `main` at `6ce6cdf` (4.1.0). Input assessed: the `provenia-v5-upgrade` kit (7 files). Research date: 2026-12-23.

This file is a working document for the upgrade branch. Remove it before the release merge; commit `e706d44` removed development notes from the public repository.

## 1. Verdict

Adopt the kit's scope and most of its craft guidance. Do not install its files as they are. Its idea is right (extend evidence-led design from UI to brand, graphic and motion work), but three of its four new domains ship prose without a check that can fail, and its one script is not compatible with the evidence system.

Governing rule for version 5:

> A domain may appear in the skill description only when Provenia has an evidence producer for it, or when the gate caps it at `UNVERIFIED_DRAFT` and says so.

## 2. What was tested

All runs used a scratch copy. The repository baseline is green: 281 tests, 281 pass, 0 fail, 0 skipped (Node 22.24.0, Chromium present).

### 2.1 Defects that stop the kit from being installed

| ID | Finding | Evidence |
|---|---|---|
| K-1 | Copying the kit's `SKILL.md` stops the CLI. `metadata.version` is unquoted; `lib/envelope.mjs:9` requires quotes and throws at import. | `provenia.mjs --version`, `check_repo.mjs` and `build_portable.mjs --check` all throw `TypeError`. `contracts`, `doctor`, `gate` and `init` test files all fail. |
| K-2 | Wrong file names. The kit names `provenia.js` and `svg-audit.js`; the router is `provenia.mjs` and loads `cmd/<name>.mjs` exporting `main(argv)`. | `Cannot find module .../provenia.js` |
| K-3 | The kit targets 4.0.0 and quotes 77 lint rules. The repository is 4.1.0 with 83. | `rules.json` |
| K-4 | The `svg-audit` output is not a Provenia envelope: wrong `schema_version`, `tool`, `target`, `surface`, `run`, check IDs and measurement shape. The gate cannot consume it. | `validate()` against `envelope.schema.json` |
| K-5 | The description is 721 characters; `check_repo` allows 700. | measured |
| K-6 | `build_portable.mjs` has a fixed `ORDER`; the five new references would be missing from the portable file. | source |
| K-7 | The guide runs `tools/check_contract.mjs`, which is not in this repository. It belongs to Kinetia. | `ls tools` |

### 2.2 Regressions against 4.1

The guide says existing rules remain intact. `## C2. Motion` is intact. These safeguards are missing from the kit's `SKILL.md`:

- never add a second styling system;
- a native platform leaves scope only by the user's recorded decision;
- failure condition for missing required states and flows;
- failure condition for destructive-action protection;
- paste `report.md` instead of hand-writing the proof table.

The kit also adds an unconditional "stop and wait" greyscale checkpoint. `AGENTS.md` forbids unconditional phase approvals.

### 2.3 `svg-audit` gives wrong answers

| Input | Kit result | Correct result |
|---|---|---|
| File that is not SVG but contains the text `viewBox="0 0 1 1"` | exit 0 | FAIL |
| Truncated, malformed SVG | exit 0 | FAIL |
| `<script>`, `onclick`, external `<use href>` | exit 0, no finding | FAIL |
| Live text in `<foreignObject>` or `<svg:text>` | exit 0, no finding | FAIL |
| Self-closing `<image/>` | not detected | FAIL |
| `<text>` inside an XML comment | FAIL | PASS |
| White rectangle on white (nothing visible) | PASS | FAIL |
| 600 implicit line segments after one `M` | counted as 2 commands | about 600 |
| Outlined Noto Kufi "بروفينيا" / "Provenia" | warning: 200 / 175 commands, limit 120 | PASS |

The 16 px rule is also wrong. A detail of 1/48 of the viewBox is 0.33 px wide at 16 px. A circle of radius 5.34 on a 256 viewBox passes the kit's rule; rendered at 16 px in Chromium its darkest pixel has a contrast of 1.17:1 on white. Radius 8 gives 1.69:1 and radius 16 gives 10.37:1. Legibility has to be measured from rendered pixels, not from attributes.

### 2.4 The gate cannot see new surfaces

`requiredSurfaces()` handles `web` and the native platforms only. With the `verified` fixture and `surfaces: ["web", "brand-logo"]` passed to `evaluate()`, the result is `VERIFIED_FOR_REVIEW` and the logo is never mentioned. Extending only the schema enum would therefore create a false pass. Phase 0 fixes this before any new domain is added.

### 2.5 Kit claims checked against sources

| Kit claim | Result |
|---|---|
| DTCG 2025.10 is a stable Community Group report, not a W3C Standard | Correct. [Format module](https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/) |
| "Verified hex strings" are acceptable colour values | Incorrect for 2025.10: colour is an object with an optional `hex` fallback ([secondary source](https://dev.to/ozzy_design/design-tokens-went-stable-colours-and-dimensions-are-objects-now-a-converter-and-validator-5374)). Re-read the Color module itself in Phase 2. |
| Sora as an example video model | Out of date. The app closed 2026-04-26; API shutdown was set for 2026-09-24 ([OpenAI community post linking the help article](https://community.openai.com/t/release-sora-2-open-weights-before-shutdown/1388719)). Name capabilities, not vendors. |
| Logos need 3:1 under WCAG 1.4.11 | Incorrect as a WCAG claim. [Logos are exempt](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Keep 3:1 as a labelled Provenia policy. |
| Reduced motion for idle character loops cites 2.3.3 | Incomplete. [2.3.3 is AAA and covers interaction-triggered motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). Auto-playing loops fall under 2.2.2, Pause, Stop, Hide. |
| dotLottie has state machines and themes | Correct. [dotLottie 2.0](https://dotlottie.io/spec/2.0) |
| Rive suits interactive characters | Correct but incomplete. [Free exports show a Rive splash screen](https://rive.app/pricing); removing it needs a paid plan. |
| Outlook needs table layouts | Correct, and for longer than expected: Microsoft extended classic Outlook to at least 2035 for subscriptions ([Office Watch, citing MC1594989](https://office-watch.com/2026/classic-outlook-support-2035/)). |
| Blind critic loop | Source identified: [gauntlet-loop](https://github.com/robonuggets/gauntlet-loop), CC BY 4.0. The kit does not credit it. Attribution is required. |
| Live tweaker "inspired by ui-tweaker-skill" | [Repository](https://github.com/dhosruiasn/ui-tweaker-skill) licence not confirmed. Do not paraphrase until read. |

## 3. Final deliverable

**Provenia 5.0.0**: brand marks, brand tokens and static graphics, on the existing evidence system.
**Provenia 5.1.0**: email, print, motion and video, and the critic loop.

| Domain | Surface | Producer | Best state |
|---|---|---|---|
| UI (existing) | `web`, `rn-web`, `android`, `ios` | unchanged | `VERIFIED_FOR_REVIEW` |
| Logo, symbol, wordmark | `mark` | `mark-audit`: static and rendered | `VERIFIED_FOR_REVIEW` |
| Brand tokens and memory | none (shared input) | `tokens` | gate check, no surface of its own |
| Poster, social, slide, one-pager | `graphic` | `render --target graphic` | `VERIFIED_FOR_REVIEW` |
| Email (5.1) | `email` | static lint and browser simulation | `UNVERIFIED_DRAFT` until the user records a real-client check |
| Print (5.1) | `print` | PDF box, font and colour inspection | `UNVERIFIED_DRAFT` until the user records a printer preflight |
| Video, character loops (5.1) | `video` | `media-audit` through ffprobe and ffmpeg | `VERIFIED_FOR_REVIEW` for technical checks only |

Out of scope: trademark clearance, native `.pptx` or Figma export, bundled image or video generation, print certification, automatic taste scoring.

## 4. Tools, libraries and assets

Runtime rule unchanged: scripts use Node 22 built-ins only. Everything else is an optional capability. If it is missing, the check is `SKIPPED` with a reason.

| Need | Choice | Version and licence read 2026-12-23 | Notes |
|---|---|---|---|
| Render marks and graphics | Existing `browser.mjs`, `cdp.mjs`, `png.mjs`, `color.mjs` | in repository, MIT | No new dependency. |
| Parse SVG | New small XML tokenizer in `lib/svg/` | own code | Replaces regular expressions. |
| Shape and outline Arabic wordmarks | Optional HarfBuzz: `uharfbuzz` with `fonttools`, or `harfbuzzjs` | 0.57.0 Apache-2.0; 4.69.1 MIT; 1.6.4 MIT | Tested with the Python pair: "بروفينيا" shaped with correct joins and dots. |
| Arabic test font | Noto Kufi Arabic | 0.4.3, MIT and OFL-1.1 | Used for the test above. |
| Token format | DTCG 2025.10 | Community Group final report | `.tokens.json`; own validator. Style Dictionary 5.8.1 (Apache-2.0) stays a user-side option. |
| Print PDF (5.1) | Optional WeasyPrint | 70.0 | `--pdf-variant pdf/x-4` produced correct TrimBox and 3 mm BleedBox. The test file had no OutputIntent, so it does not prove PDF/X-4 conformance. An ICC profile from the printer is required. |
| HTML to video (5.1) | Optional HyperFrames | 0.10.63, Apache-2.0 | Preferred over Remotion 4.0.551, which needs a [company licence above 3 employees](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md). |
| Media inspection (5.1) | Optional ffprobe and ffmpeg | user-installed | |
| Interactive motion (5.1) | Rive or dotLottie, by project need | `@rive-app/canvas` 2.61.0, `@lottiefiles/dotlottie-web` 0.85.0, both MIT | Guidance only. Kinetia keeps UI motion. |

Versions belong in `docs/RESEARCH_LOG.md`, not in skill rules.

## 5. Ordered steps

One pull request per phase, in order. Every phase ends with `check_repo` printing `ok`, 0 test failures and an unchanged `## C2. Motion`.

### Phase 0: make the core safe to extend

1. Replace the special cases in `requiredSurfaces()` with the adapter registry.
2. Cap the project at `UNVERIFIED_DRAFT` with finding `surface-without-adapter` when a surface has no adapter or no producer.
3. Read `metadata.version` with or without quotes, and fail with a readable message.
4. Make `build_portable` fail when a reference is not listed in `ORDER`.
5. Record the decisions in `docs/DECISIONS.md`.

Accept when:
- the section 2.4 case returns `UNVERIFIED_DRAFT` and names the unchecked surface;
- all existing gate fixtures return the same state as before;
- the kit's frontmatter no longer crashes the CLI.

### Phase 1: `mark`

1. Add `cmd/mark-audit.mjs`, `lib/svg/` and `lib/adapters/mark.mjs`. Use `createEnvelope`, `addCheck` and `addMeasurement`.
2. Static blocking checks: well-formed SVG root; valid `viewBox`; no live text including `foreignObject` and namespaced text; no raster; no script, event handler or external reference. Filters, gradients, colour count and path complexity are leads.
3. Rendered checks at 16, 32, 64 and 256 px, on light and dark, in one colour and reversed: non-empty ink, no clipping at the viewBox edge, and detail survival measured from pixels. Save one contact-sheet PNG as evidence.
4. Compare connected components at 256 px and 16 px to detect lost dots and closed counters. Ship it as a lead until calibrated on at least 20 real marks; the clone guard set this precedent.
5. Arabic wordmarks: with HarfBuzz and the source font, compare the outline with the shaped reference. Without them, `SKIPPED`.
6. Write `references/brand-mark.md` from the kit's logo pack. Greyscale directions are always delivered first. Wait for the user only when they have not already authorised the full kit; otherwise continue with the recommended direction and say so.

Accept when:
- every row in the section 2.3 table returns the correct result, as a test;
- the output validates against `envelope.schema.json` and `gate --reverify` reproduces it;
- outlined Arabic and Latin wordmarks pass without a complexity failure.

### Phase 2: brand memory and tokens

1. Add `cmd/tokens.mjs` with `check` and `css`. Validate DTCG structure, names, value types, alias targets and cycles.
2. Read the DTCG Color module before writing the colour rule.
3. Generate CSS custom properties and report drift between generated and committed files.
4. Store brand memory in `.provenia/brand/`. Keep `BRAND.md`, `voice.md` and the token file. Leave out `style-recipes.json` until a command reads it.
5. Connect tokens to the proof ledger through the existing `ledgerId`, so brand tokens do not become a second source of truth.

Accept when:
- a hex-string colour, an alias cycle and a token with children each fail with file and path;
- one token file drives a web fixture and a graphic fixture;
- a hand-edited generated file is reported as drift.

### Phase 3: static graphics, then release 5.0.0

1. Add `render --target graphic` for fixed-size HTML or SVG artboards. Check exact pixel size, clipped content, safe zone, loaded fonts, contrast and Arabic typography. Reuse the web probes.
2. Slides are artboards of the same type. Treat platform sizes as dated data, not as rules.
3. Merge `SKILL.md` by hand from 4.1. Keep all five safeguards from section 2.2, a body of at most 1,500 words and a description of at most 700 characters.
4. Add trigger cases for logo, poster and video requests, and re-check the existing cases.
5. Run the evaluation in section 6. Update the changelog, citation, credits and portable file. Remove this plan.

Accept when:
- fixtures for clipped Arabic text, a missing font and a wrong size all fail;
- 4.1 UI fixtures keep their gate states;
- the section 6 threshold is met.

### Phase 4: email and print (5.1)

- Email: lint for unsupported layout, missing `alt`, missing dimensions and message size; render with images blocked and in a dark simulation. A browser simulation never counts as a client test.
- Print: read TrimBox, BleedBox, embedded fonts, image resolution and OutputIntent from the PDF.

Accept when both surfaces stay at `UNVERIFIED_DRAFT` without a user-recorded external check.

### Phase 5: motion and video (5.1)

- `media-audit`: dimensions, frame rate, duration, codec, alpha, first-to-last frame difference for loops, poster frame, caption file, and frame-to-frame anchor drift.
- Auto-playing loops need a pause control or a duration under five seconds (WCAG 2.2.2), as well as a reduced-motion alternative.
- UI motion evidence stays with Kinetia through G21.

Accept when a drifting loop, a visible seam and a wrong aspect ratio each fail on a generated fixture.

### Phase 6: critic loop, then release 5.1.0

- Fresh context, labels removed, binary choice, at most 3 rounds.
- Run each comparison twice with A and B swapped. Different answers count as a tie. [Position bias in model judges is documented](https://arxiv.org/abs/2406.07791).
- Critic findings are leads. They never raise or lower the gate state.
- Live tweaker: development preview only. Build it after its source licence is confirmed, or design it independently.

Accept when a swapped-order disagreement is reported as a tie and no critic result changes a gate state.

## 6. Proof that version 5 is better

No evaluation in this repository has ever been run (`evals/`, decision D-7). Passing tests show that the tools work, not that the designs improve.

Before Phase 1, freeze 6 briefs: Latin mark, Arabic mark, bilingual lockup, social graphic, Arabic poster, existing-UI edit. Run each with 4.1 and 5.0, using the same agent and model. The maintainer picks blind between unlabelled pairs.

Release threshold: version 5 is preferred in at least 4 of the 5 brand and graphic briefs, the UI brief does not get worse, and no gate result is false. This is a small sample. It supports a release decision, not a public performance claim.

## 7. Risks and open unknowns

| Risk | Mitigation |
|---|---|
| Broader scope weakens the existing UI workflow | Phase 0 first; unchanged UI fixtures; UI brief in the evaluation. |
| A technical pass is read as design quality | The gate line names the surfaces checked. Visual judgement stays labelled as a reviewer assessment. |
| Pixel checks reject good marks | Survival checks start as leads and are calibrated on real marks. |
| Skill grows past its context budget | Load one domain reference per task; keep existing word limits. The portable file has 16,260 of 26,000 words in use and the kit's references add 3,865. |
| Kinetia or Lumeni breaks on new surface names | Test both consumers against the new enum before the 5.0.0 release. |
| SVG files from users carry active content | Block scripts and external references before rendering; render with network disabled. |
| Legal over-claim | Say plainly that no trademark clearance was done, and record font licences. Copyright guidance is US-only; local rules are not covered. |

Open unknowns:

1. Pixel-survival threshold: needs the 20-mark calibration set.
2. HarfBuzz on Windows: tested on Linux only.
3. Licence of ui-tweaker-skill.
4. Whether Kinetia and Lumeni validate `surface` strictly.
5. Agent, model and cost limit for the evaluation (D-7).

## 8. First step, ready to run

Paste this into a coding agent opened at the repository root:

```text
Task: Provenia 5, Phase 0 only. Read AGENTS.md and docs/plans/v5-upgrade-plan.md sections 2.4 and 5 (Phase 0).

Start with a failing test. In tests/gate.test.mjs, load the `verified` fixture, set
config.surfaces to ["web", "mark"], and assert that evaluate() returns UNVERIFIED_DRAFT with a
finding `surface-without-adapter` that names "mark". Confirm it fails on the current code, where
the state is VERIFIED_FOR_REVIEW.

Then:
1. In scripts/lib/gate.mjs, derive required surfaces from the adapter registry. Any configured
   surface without an adapter caps the project at UNVERIFIED_DRAFT.
2. In scripts/lib/envelope.mjs and tools/, accept quoted and unquoted metadata.version. Throw a
   readable error when it is missing.
3. In tools/build_portable.mjs, fail when a file in references/ is not in ORDER.

Constraints: Node 22 built-ins only. Do not change "## C2. Motion", the schema enums, SKILL.md or
the version. Do not add any new domain. Existing gate fixtures must keep their states.

Done when: node tools/check_repo.mjs prints ok; node tools/build_portable.mjs --check passes;
node --test "tests/**/*.test.mjs" reports 0 failures; git diff --check is clean.
Report the results and open one pull request. Do not merge it.
```
