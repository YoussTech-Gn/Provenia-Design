# Decisions

Maintainer decisions for Provenia 4.0. `X-` rows were made by the maintainer (YoussTech) before work began. `P-` rows were made during the work; each says who decided. Open questions are listed last with the default that applies until they are answered.

## Made by the maintainer

| ID | Decision |
|---|---|
| X-1 | One skill covers Web (Next.js, HTML/CSS/Tailwind) and Mobile (React Native + Expo) as first-class surfaces. |
| X-2 | NativeWind is the primary styling system on React Native + Expo; plain `StyleSheet` is the fallback. NativeWind RTL and logical-property support is verified from source before any rule depends on it. |
| X-3 | Target the newest Expo SDK, React Native and NativeWind; `doctor` reads the installed versions so version-dependent rules stay accurate. No rule says "latest". |
| X-4 | Flutter, Kotlin/Jetpack Compose and SwiftUI are reference-only: no lint or render adapter now, behind a clean adapter boundary. |
| X-5 | Distil the highest-value Expo-skills rules into Provenia, credited under MIT in `CREDITS.md`; SKILL.md body stays at or under 1,500 words; `## C2. Motion` stays Kinetia-safe; a portable single-file build is published. |
| X-6 | Strict mobile gate: no `VERIFIED_FOR_REVIEW` for a mobile deliverable without phone, emulator or simulator evidence. Expo Web alone is `MEASURED(surface=rn-web)` and capped. |
| X-7 | Device verification uses the maintainer's `adb`, real Android phone and emulator. |
| X-8 | SKILL.md is split into SKILL.md plus references, with a generated portable single file. |

## Made during the work

| ID | Date | Decided by | Decision |
|---|---|---|---|
| P-01 | 2026-12-12 | YoussTech | Release 4.0.0 contains Phases 0–2 only (the proof core: ledger, gate, lint, `measure-image`, `contrast`, `doctor`, web and React Native static checks). The browser render audit, URL extraction and the Android device adapter (Phase 3) and the eval runs (Phase 4) move to 4.1. Until 4.1, native surfaces can only reach `UNVERIFIED_DRAFT`, which is the honest result. |
| P-02 | 2026-12-12 | YoussTech | Work happens on GitHub: branch `provenia-2`, one pull request per phase, reviewed by the maintainer before merge. This replaces the "local commits only" rule of the design brief. Nothing is tagged, released or published without the maintainer's go-ahead. |
| P-03 | 2026-12-12 | YoussTech | The web browser render (`render --target web` over CDP or Playwright, with the RTL render checks) moves into 4.0.0, so web deliverables can reach `VERIFIED_FOR_REVIEW`. `render --target rn-web`, `extract-url`, the clone guard and the Android device adapter stay in 4.1. |

## Notes from the 4.1 work (where the code or a source differed from the 4.1 brief)

| ID | Date | Note |
|---|---|---|
| N-1 | 2026-12-14 | P0-9: the Expo / React Native ceiling lives in `NW-06.verifiedCeiling`, not in `appliesTo` entries as the brief suggested. `appliesTo` feeds `factApplies()` (lint certainty), so an `expo` entry there would make NW-06 "apply" by the Expo version alone. Source read for the ceiling: nativewind `docs/rc-compatibility.md` at `e2446dc` ("Expo 57.0.22 with React Native 0.86.3"). |
| N-2 | 2026-12-14 | The same document names the published RC pair as NativeWind `5.0.0-rc.1` with react-native-css `3.1.0-rc.1`, while NW-06 lists `5.0.0-rc.2` (engine react-native-css `4.0.0-rc.1`, from the npm registry). Not changed here: the fact needs a re-read of the registry and the docs before either value moves. |

## Open (default applies until answered)

| ID | Question | Default |
|---|---|---|
| D-1 | Release as `4.0.0` and call it "Provenia 2.0" only in conversation? | Yes, `4.0.0` |
| D-3 | Merge branch `kinetia-pointer` (PR #6)? | Do not merge; the pointer sentence goes to `references/motion.md` and the two trigger negatives to the trigger eval list |
| D-4 | Node 22+ as the only runtime for new scripts; keep `wcag_contrast.py` deprecated until 5.0? | Yes |
| D-5 | Credit Vercel's Web Interface Guidelines for the C4 topic overlap? | Yes |
| D-6 | Ship optional Claude Code and Cursor gate hooks, off by default? | Yes, snippets only (4.1) |
| D-7 | Which agents and models run evals, and any cost limit? | None provided: evals `NOT_RUN` |
| D-8 | Digit system for Arabic fixtures? | Western digits (0–9) |
| D-9 | Provenia's audit covers contrast, targets and focus for its own output; Lumeni keeps whole-journey UX review? | Yes; shared envelope, no shared code |
| D-10 | Copy-filler lists (en / fr / ar)? | Keep as warnings |
| D-11 | Publish showcase screenshots in the public repo? | Yes, only from real runs |
| D-12 | Install Chrome or Playwright for render acceptance? | Ask when 4.1 starts |
| D-13 | iOS scope while no Mac or simulator is available? | Record "iOS out of scope" as a user scope decision; the gate prints `ios=OUT_OF_SCOPE` |
| D-14 | NativeWind line for fixtures and doc examples? | Both v4 and v5 get lint fixtures. The E7 scenario uses whatever `nativewind` `latest` is when it is built. `evals/04-arabic-wallet-expo.md` and `evals/05-rnweb-honesty.md` are scenario files only; neither was run |
| D-15 | Installed Expo/RN newer than any pair NativeWind documents? | Warn only (`unverified-pair`) |
| D-16 | Ship the opt-in `rn-i18n-probe` and `provenia-build` templates? | Yes, templates only (4.1) |
| D-17 | Accept a dev deep link as the RTL switch below Android 13? | Yes, opt-in (4.1) |

## 5.0 (2026-12-23)

| ID | Decision | Why |
|---|---|---|
| V5-1 | All phases ship together as `5.0.0` instead of a 5.0 / 5.1 split | The gate, schemas and routing change once |
| V5-2 | File surfaces are part of the gate, not a separate tool | One set of statuses and one final line |
| V5-3 | Email and print need a check recorded by the user (G23) | No local render reproduces Outlook or a press |
| V5-4 | Subjective or statistical checks are leads | Real published logos fail them often |
| V5-5 | Platform sizes and safe zones are dated data, not rules | They change without notice and the source is secondary |
| V5-6 | Arabic checks run only when `config.rtl` is set. A HarfBuzz outline comparison for Arabic wordmarks was not built | Most brand and video work is in French and English |
| V5-7 | No live tweaker | The licence of the project it was modelled on is unconfirmed |
| V5-8 | No style recipes | They pull every brand towards the same looks |
| V5-9 | `wcag_contrast.py` stays (D-4) | Removing it helps nobody |
| V5-10 | The six-brief comparison with 4.1 is `NOT_RUN` | It needs a person to choose blind |

Unverified: whether Kinetia and Lumeni accept envelopes with the new surface names.

## 5.1 (2026-12-23)

| ID | Decision | Why |
|---|---|---|
| V51-1 | The glance test stays the default for logos; an abstract route is added beside it (YoussTech) | It came from the reasons given in the 4.1 comparison, and published research supports descriptive marks for unfamiliar brands |
| V51-2 | Mono loss is measured by adding the channels, not with FFmpeg's `aphasemeter` | The correlation stayed at +0.52 while a 1500 Hz part disappeared in mono, and went negative on harmless stereo width |
| V51-3 | A true peak above 0 dBTP does not block | A tone whose highest sample is -3.0 dBFS reads +0.6 dBTP: over zero without a clipped sample |
| V51-4 | No surface for sound files alone | It would change the gate and schemas for work nobody has asked for yet |
| V51-5 | No `--motion-ready` check on SVG groups | Group names are easy to add and prove nothing; one sentence of guidance is enough |
| V51-6 | Arabic captions are checked only with `--lang ar`; bidi order is not checked | Most videos are in French and English, and a text file does not show the rendered order |

## 5.2 (2026-12-23)

| ID | Decision | Why |
|---|---|---|
| V52-1 | A surface `audio` for sound files alone. Replaces V51-4 (YoussTech) | `sound.md` asks for sonic logos and interface sounds as files, and the gate could only call them drafts |
| V52-2 | `--audio` is explicit; a file without a picture is not taken for a sound by itself | A video export that lost its picture must fail, not pass as a sound |
| V52-3 | No loudness target, duration limit or DC offset check for sound files | The file is mixed later; the tool cannot tell a tap from a confirmation; an offset is heard as a click, which `audio-edges` finds |
| V52-4 | The new lines for video, logo animation and sound timing are not shipped; the brand sheet lines are | 5.1 won all four motion briefs and 5.2 both brand sheets in the blind comparison (`evals/08`) |

## 5.3, not released (2026-12-23)

| ID | Decision | Why |
|---|---|---|
| V53-1 | The new logo guidance (match by shape, nine sketches, choose twice) is not released | It failed `evals/09` twice: over eight logos 5.3 was chosen three times, 5.2 four times, one tie |
| V53-2 | The `mark-sheet` command and the line that a brand signature needs a shape are not released either | The command served the withdrawn guidance; the line won one set of posts and lost one |
| V53-3 | No library of creativity methods, no random seeds, no scores | Published tests: elaborate method prompts did not raise novelty, far analogies did not help models on average, and a model's creativity score hardly follows people's |
| V53-4 | Not adopted from the outside brief: cuts per minute, retention targets, fixed scale ratios, grain on every video, tool prices | Unnamed data, or recipes that make brands look alike, or facts that age in weeks |

## Mark types and video genres (2026-12-23)

| ID | Decision | Why |
|---|---|---|
| V53-5 | The mark type guide, the video genre table and their direction stops are not released; both files keep the 5.2 text | Chosen for two of three logo sheets and two of six videos, below the criteria set before the runs (`evals/10`) |
| V53-6 | A social reel is not a genre | It is a format that can carry any of them |
| V53-7 | Each file was to ship or leave on its own result, without a second round (YoussTech) | A second try raises the chance of passing by luck |

## Picture first and 3D scenes (2026-12-24)

| ID | Decision | Why |
|---|---|---|
| V53-8 | The `scene` command, the Blender kit and `scene.md` are not released; version 5.2.0 stays as it is | Chosen for four of six briefs, with five needed by the criteria set before the runs (`evals/11`) |
| V53-9 | No second round on the same text | Set before the runs. A second try raises the chance of passing by luck |

## Tool discovery (2026-12-24)

| ID | Decision | Why |
|---|---|---|
| V53-10 | `doctor` names installed production tools; `SKILL.md` gets no line about it | Four of four sessions with 5.2 used Blender without being told (`evals/12`), so a line would cost words without proof |
| V53-11 | A tool counts only when its program file is found; nothing is started | An uninstalled program leaves its folder behind, and starting a large program to ask its version is slow and visible |
| V53-12 | After Effects stays a name in the `doctor` line, without a scripted route in `integrations.md` | On a real Windows PC `aerender` rendered three of three, but opening the program to build the project showed a System Compatibility Report each time, before the script could suppress dialogs |
