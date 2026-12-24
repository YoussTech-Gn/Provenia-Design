# Research log

Sources read while designing Provenia 4.0, with the commit and date each was read. This log records what was read; `CREDITS.md` records which ideas were adopted. A source listed here is not necessarily credited.

Rules that apply to every source below: ideas may be re-expressed in Provenia's own words and code; no code, prose, rule text, tables, data or fixtures are copied. Sources with no LICENSE file are read for orientation only and are not paraphrased.

## Android E7 evidence (2026-12-14)

A physical A142 phone running API 37 captured two installed-app routes in light mode at font scales 1, 1.3 and 2, and in dark mode at scale 1. The four original settings matched after the run. The SDK, commands, and remaining coverage gaps are in [Android shell commands](research/2026-12-facts-4.1.md#c-android-shell-commands-p1-1-render---target-android).

The locale help command printed the locale operations and exited 255. The direct locale read exited 0. A separate hierarchy excerpt showed a clickable navigation item with visible text in its direct non-focusable child. [Android's guidance for grouped views](https://developer.android.com/guide/topics/ui/accessibility/views/principles-views#groups-related-content) describes this labeling pattern. The regression fixtures include sanitized excerpts from these observations.

## Sources (read 2026-12-11)

| # | Source | Commit | License (as found) | Role |
|---|---|---|---|---|
| 1 | pbakaus/impeccable | `bc91dce` | Apache-2.0 (+ NOTICE.md) | detector, hooks, baseline, modes |
| 2 | Leonxlnx/taste-skill | `952435f` | MIT, (c) 2026 Leonxlnx | finish gate, waivers, zero-dep CDP |
| 3 | oil-oil/oil-ui | `791ed5c` | MIT, (c) 2026 oil-oil | reference measurement, compare, mask |
| 4 | anthropics/skills `frontend-design` | `c82f95b` | Apache-2.0 (`LICENSE.txt` in folder) | anti-default calibration list |
| 5 | nextlevelbuilder/ui-ux-pro-max-skill | `95b29e8` | MIT, (c) 2024 Next Level Builder | RTL data contract, font licences |
| 6 | arvindrk/extract-design-system | `1873741` | MIT, (c) 2026 Arvind | computed-style extraction, audit |
| 7 | WCF900905/screenshot-to-design-system | `030e300` | MIT, (c) 2026 wuchengfei | per-control sampling |
| 8 | Dammyjay93/interface-design | `2f9be32` | MIT, (c) 2026 Damola Akinleye | signature, memory, deslop |
| 9 | emilkowalski/skills | `8191efe` | MIT, (c) 2026 Emil Kowalski | easing pair |
| 10 | vercel-labs/agent-skills `web-design-guidelines` + vercel-labs/web-interface-guidelines | `18e8440` / `434b7f9` | MIT, (c) 2025 Vercel Labs | rule list, `file:line` output |
| 11 | jakubkrehel/skills `viewport-audit` | `db4bc36` | MIT | widths from breakpoints, certain vs lead |
| 12 | jamalmohafil/claude-skills `arabic-design` | `8e6fa73` | MIT, (c) 2026 Jamal Mohafil | Arabic letter-spacing, `direction: ltr` leak, `الـ` + Latin trap |
| 13 | almubarmij/arabic-ai-skills `arabic-rtl-*` | `08d3b9d` | MIT, (c) 2026 alMubarmij | RTL sentinel check, mobile RTL failure modes |
| 14 | YoussTech-Gn/Kinetia | `725ec52` | MIT | contract consumer (parses SKILL.md `## C2. Motion`) |
| 15 | YoussTech-Gn/lumeni | `f09cc8f` | MIT | shared JSON envelope |
| 16 | agentskills.io/specification | page read 2026-12-11 | — | frontmatter limits |
| 17 | expo/skills (`expo-native-ui`, `expo-design-system`, `expo-ui`, `expo-animation`, `eas-simulator`) | `6ec5639` | MIT, (c) 2025-present 650 Industries (Expo); `expo-animation` also MIT (c) 2026 Emil Kowalski | distilled: adopt-before-build, drift bands, mobile AI-app tells, native idioms |
| 18 | vercel-labs/agent-skills `react-native-skills` | `18e8440` | MIT declared in SKILL.md + README; **no LICENSE file** | RN idioms (continuous corners, `gap`, Pressable, native modals) |
| 19 | callstack/agent-device (npm `agent-device` 0.22.1) | npm 2026-12-11 | MIT (npm registry; repo LICENSE MIT, checked 2026-12-12) | optional device controller; accessibility-tree-first evidence |
| 20 | android/skills (`devtools/android-cli`, `jetpack-compose/adaptive`) | `3b5552a` | Apache-2.0 (`LICENSE.txt`) | `android layout` JSON tree as primary evidence, screenshot secondary |
| 21 | ozdemirburak/swiftui-hig-skill | `69d0a38` | MIT, "The swiftui-hig-skill contributors" (GitHub API says NOASSERTION) | rule-cited findings; code-checkable / judgment / not-applicable coverage classes; reference-only routing for SwiftUI |
| 22 | nativewind/nativewind tag `nativewind@4.2.7` (`35e054a9`) and `main` (`e2446dc`) | as shown | MIT, (c) 2023 Mark Lawlor | facts only (see facts table) |
| 23 | nativewind/react-native-css `main` | `9e140fa` | MIT, (c) 2025 Mark Lawlor | facts only (see facts table) |
| 24 | reactnative.dev `I18nManager`, `layout-props`; react-native PR #59404; RN `v0.89.0` `I18nManager.js` | read 2026-12-11 | MIT (React Native) | facts only (see facts table) |
| 25 | Read, not adopted: callstackincubator/agent-skills `59e9d17` (MIT), flutter/skills `ff6d472` (BSD-style), twostraws/swiftui-agent-skill `f2920b6` (MIT), umitozturk/swiftui-craft `ae4fe71` (MIT), jpoindexter/ios-skills `2c25c9e` (MIT) | as shown | as shown | named in `references/integrations.md` as skills to defer to; no credit line unless an idea is adopted |
| 26 | Read for orientation only, nothing used or paraphrased: gdlbo/material-skill `2e5acea`, ykswang/apple-hig-skill `9dbbb98` | as shown | **no LICENSE file** | none |

## Verified NativeWind, React Native and Expo facts (read 2026-12-11)

Each fact applies only to the versions named. `assets/data/nativewind-support.json` (Phase 1) encodes them as data. A rule that depends on a fact is a `lead`, never a blocking failure, for any other installed version.

| ID | Fact | Evidence |
|---|---|---|
| NW-01 | **Margins/paddings.** Tailwind `ms-* me-*` / `ps-* pe-*` compile to CSS `margin-inline-*` / `padding-inline-*`. v4.2.7 maps them to RN `marginStart/marginEnd` and `paddingStart/paddingEnd` (rename map lines 58–61; cases 1151–1163, 1227–1235). v5 (`react-native-css` `main`) passes them through as `marginInlineStart/End`, `paddingInlineStart/End` (no rename entry). RN documents all of these props as direction-aware. | `nativewind@4.2.7` `packages/react-native-css-interop/src/css-to-rn/parseDeclaration.ts`; `react-native-css@9e140fa` `src/compiler/declarations.ts` lines 253–279; reactnative.dev/docs/layout-props |
| NW-02 | **Insets `start-*`/`end-*`.** v4.2.7 forwards the property name `inset-inline-start/end` unchanged (lines 528–537), which RN documents as **New Architecture only**; v5 tests expect `insetInlineStart/End`. | same files; `src/__tests__/native/logical-inset-contract.test.tsx`; RN layout-props "insetInlineStart is only available on the New Architecture" |
| NW-03 | **Borders.** v4.2.7: shorthand `border-inline-start/end` → **`border-left/right`** (physical; lines 1014–1031). v5: `border-inline-*-width/color` → `border-start-*` / `border-end-*` (RTL-aware; `propertyRename`). Logical radii (`border-start-start-radius` etc.) are handled by both. Per-side border *style* is dropped in v5. Longhand cases of v4 were not read: **VERIFY** with fixture NW-FIX-03. | parseDeclaration.ts; declarations.ts lines 58–101 |
| NW-04 | **`text-start` / `text-end` do not work.** Both engines' `parseTextAlign` accept only `auto, left, right, center, justify`; any other value (`start`, `end`) adds a warning and is **dropped**. RN's default `textAlign: "auto"` follows the text's own direction. | v4 parseDeclaration.ts ~2551–2562; v5 declarations.ts 2620–2630 |
| NW-05 | **`rtl:` / `ltr:` variants on native are unreliable.** v4: boolean media features `rtl`/`ltr` read `I18nManager.isRTL` (conditions.ts 401–404), but issue nativewind#1433 (open, labelled "deferred (post-5.0)", "needs reproduction", updated 2026-07-08) reports the prefixed class applies regardless; the only upstream test (`states.tsx:78`) never sets `isRTL`. v5: `@media (dir: rtl)` reads `I18nManager.isRTL` (media-query.ts), but react-native-css#453 (open; Tailwind 4 `:dir()` is down-compiled to `:lang()` and the rule was silently dropped) is unresolved; a commenter on 2026-10-08 says it no longer reproduces on `main`, and PRs #459/#461/#472 are linked; maintainers have not confirmed. | issue pages; conditions.ts; media-query.ts; `src/__tests__/native/direction-media.test.tsx` |
| NW-06 | **Versions.** `nativewind@latest` = 4.2.7 (peer `tailwindcss` > 3.3.0; engine `react-native-css-interop` 0.2.7). `nativewind@rc`/`preview` = 5.0.0-rc.2 (peers `tailwindcss` > 4.1.11, `react-native-css` 4.0.0-rc.1; engine requires React ≥ 19, RN ≥ 0.81, `@expo/metro-config` ≥ 54). Configuration differs: v4 uses `nativewind/babel` + `withNativeWind`; v5 uses plain `babel-preset-expo` + `withNativewind` (lower-case "w") + `@import "nativewind/theme"`. v4.2.7's docs state Expo SDK 57 support; v5's migration docs name Expo 57 / RN 0.86 as the verified target. **No NativeWind document read states support for Expo SDK 58/59 or RN 0.89**: treat the pair as `unverified-pair` (lead-level warning), not an error. | npm registry; nativewind docs/installation page; `docs/v4-to-v5-migration.md`, `docs/rc-compatibility.md` |
| NW-07 | v5 documents CSS utilities that are rejected on native (e.g. `w-fit`, `fixed`, `overflow-auto`, `order-*`, `inset-auto`, `border-none`): lint `nw-native-rejected-utility` (warn/certain for v5 versions listed) uses the list in `docs/rc-compatibility.md` at read time. | `nativewind/docs/rc-compatibility.md` |
| RN-01 | `I18nManager.doLeftAndRightSwapInRTL` defaults to **true**: `left`/`right` styles swap in RTL. `allowRTL`/`forceRTL` take effect on the next app start; `forceRTL` is for development/testing. `isRTL` is true when the device language is RTL **and** `android:supportsRtl="true"` (Android) / the language is a known region (iOS). RN 0.89.0 `I18nManager.js` still exposes `doLeftAndRightSwapInRTL`. | reactnative.dev/docs/i18nmanager; raw `v0.89.0` file |
| RN-02 | RFC react-native#59404 (open, label "p: Expo"): makes `left`/`right` always physical, `start`/`end` the direction-aware API, `forceRTL` apply at runtime, iOS RTL opt-in via `RCTSupportsRTL`, deprecates `allowRTL`/`swapLeftAndRightInRTL`. Follow-ups #60458 (`start`/`end` styles), #60459 (remove swap), #60460 (runtime `forceRTL`). **Not merged in 0.89.0.** | PR page, fetched 2026-12-11 |
| EX-01 | `expo-localization` config plugin options: `supportsRTL` (default `true`), `forcesRTL` (default `false`), `supportedLocales` (enables per-app language selection in system settings). Latest `expo-localization` 58.0.5. | docs.expo.dev/versions/latest/sdk/localization |
| EX-02 | Arabic fonts on Expo: `@expo-google-fonts/noto-sans-arabic` 0.4.3, `ibm-plex-sans-arabic` 0.4.2, `cairo` 0.4.2, `tajawal` 0.4.1 exist on npm (licence field "MIT AND OFL-1.1"). | npm registry |

**Not verified (do not assert; verify before writing a rule that depends on them):** that `flex-row` mirrors under RTL in the installed RN (standard Yoga behaviour; fixture `NW-FIX-09` proves it per project); that RN's `textAlign: 'left'|'right'` is or is not swapped; NativeWind `ms-*` on-device result for v5 (fixture `NW-FIX-01`); that RN `testID` appears as `resource-id` in the Android UI tree; whether `boxShadow` requires the New Architecture on the installed RN.

## Open verification items

Items marked VERIFY in the design brief. Each gets a dated result line here when checked.

| Item | Status |
|---|---|
| NativeWind v4 longhand logical border cases (fixture NW-FIX-03) | Read 2026-12-12 in `nativewind@4.2.7` `parseDeclaration.ts` lines 662-671 and 702-711: longhand start/end colour and width map to physical `border-left-*` / `border-right-*`. Source reading only; on-device result NOT_RUN |
| NativeWind v5 `ms-*` on-device result (fixture NW-FIX-01) | NOT_RUN |
| `flex-row` mirrors under RTL in the installed RN (fixture NW-FIX-09) | NOT_RUN |
| RN `testID` appears as `resource-id` in the Android UI tree | NOT_RUN (Phase 3, moved to 4.1) |
| Callstack `agent-device` repository LICENSE file | Checked 2026-12-12 at `1a22820`: MIT, Copyright (c) 2026 Callstack |
| Claude Code `Stop` hook and Cursor `stop` hook contracts against official docs | NOT_RUN (Phase 3, moved to 4.1) |

## Core measurement sources (read 2026-12-12)

- OKLab: https://bottosson.github.io/posts/oklab/ (web article, no Git commit). Used the mathematical definition and precision update; no implementation code copied.
- PNG: https://www.w3.org/TR/2025/REC-png-3-20250624/ (dated W3C Recommendation). Used format/filter requirements; implemented only the task's 8-bit non-interlaced scope with original encoder and fixtures.
- WCAG: https://www.w3.org/TR/2024/REC-WCAG22-20241212/ (dated W3C Recommendation). Used relative luminance, contrast and thresholds; cross-checked exact pairs with the repository's existing Python helper.

## Registry check (read 2026-12-12, `https://registry.npmjs.org/-/package/<pkg>/dist-tags`)

| Package | `latest` | Other tags of interest |
|---|---|---|
| nativewind | 4.2.7 | `rc` and `preview` 5.0.0-rc.2 (still an RC) |
| react-native-css | 3.0.7 | `rc` 4.0.0-rc.1 |
| react-native-css-interop | 0.2.7 | |
| expo | 58.1.3 | `next` 59.0.0, `sdk-57` 57.0.34 |
| react-native | 0.89.0 | |
| tailwindcss | 4.3.5 | `v3-lts` 3.4.19 |
| expo-localization | 58.0.5 | `next` 59.0.0 |

## Second-hand results (reported by a research pass, not re-read)

Recorded for follow-up only. None of these is a fact entry and no rule depends on it until it is read from the primary source.

| Item | Reported result | Status |
|---|---|---|
| nativewind#1433, react-native-css#453 and PRs #459/#461/#472 still open | all open, none in `react-native-css@4.0.0-rc.1` | NOT_RUN (the page copy the lead could read is dated 2026-09-27) |
| react-native#59404 and #60458-#60460 | all open, not in 0.89.0 | #59404 confirmed open at `react/react-native` (path is real); #60458-#60460 NOT_RUN |
| `SafeAreaView` deprecated (since 0.81), not removed in 0.89.0 | docs and `index.js` | `index.js` deprecation re-read (fact RN-03); the 0.81 date NOT_RUN |
| `boxShadow` New Architecture only | RN `view-style-props` docs | NOT_RUN |
| Hermes `Intl.NumberFormat` numbering system ignored on Apple, honoured on Android | Hermes PR and Java source | Android `NumberFormat.java` at `942bdab` exists and handles `numberingSystem`/`nu` (re-read); the iOS claim and PR #2397 NOT_RUN; no on-device test |
| `writingDirection` on `Text` documented as iOS only | RN `text-style-props` docs | NOT_RUN |
| No NativeWind doc names Expo SDK 58/59 or RN 0.89+ | installation page, `rc-compatibility.md` | Consistent with NW-06; not re-read |

## 4.1 research (read 2026-12-14)

Full notes, with a status for each item: [research/2026-12-facts-4.1.md](research/2026-12-facts-4.1.md). A research pass (Gemini) answered first, and the lead re-read the rows marked "lead". Rows marked "reported" were not re-read by the lead and are not fact entries. The Cursor hooks row added while shipping the adapter was re-read from `https://cursor.com/docs/hooks` and is a fact entry (section A2).

| Source | Commit / version | License (as found) | Read by | Used for |
|---|---|---|---|---|
| `https://code.claude.com/docs/en/hooks` and `hooks-guide` | page as of 2026-12-14 | proprietary docs | lead | P1-4 Claude `Stop` hook: `decision`/`reason`, exit 2, `stop_hook_active`, 8-continuation cap, settings shape, 600 s timeout |
| `https://cursor.com/docs/hooks`, `/docs/reference/third-party-hooks` | page as of 2026-12-14 | proprietary docs | reported (host blocked for lead) | P1-4 Cursor `stop` hook: `followup_message`, `loop_count`, `loop_limit` 5, `.cursor/hooks.json` |
| `https://cursor.com/docs/hooks` | page as of 2026-12-14, re-read while shipping the adapter | proprietary docs | this change | Cursor `stop` hook verified: `followup_message`, `loop_count` from 0, `loop_limit` default 5, `.cursor/hooks.json` with `"version": 1` |
| `https://registry.npmjs.org/-/package/<pkg>/dist-tags` | 2026-12-14 | n/a | lead | dist-tags for nativewind, react-native-css(-interop), expo, react-native, tailwindcss, expo-localization |
| npm registry package documents | nativewind 5.0.0-rc.2 and 4.2.7, react-native-css 4.0.0-rc.1, react-native-css-interop 0.2.7 | MIT | lead | peer dependency ranges |
| expo/expo `packages/expo/bundledNativeModules.json` | branch `sdk-58` | MIT | lead | Expo 58 pins react-native 0.88.2 |
| `react-native-css-interop-0.2.7.tgz`, `src/css-to-rn/parseDeclaration.ts` | sha1 `c6e8d8f` | MIT | lead | NW-04: `textAlign` allows auto/left/right/center/justify only |
| `react-native-css-4.0.0-rc.1.tgz`, `src/compiler/declarations.ts` | sha1 `ab73265` | MIT | lead | NW-04 in the v5 RC: same allowed set |
| github.com/nativewind/nativewind and react-native-css releases pages | page as of 2026-12-14 | MIT | reported | RC pair notes; RN 0.88 shim mention |
| AOSP `LocaleManagerShellCommand.java` | `12f5992e4df6` | Apache-2.0 | reported | P1-1 `cmd locale set-app-locales` |
| developer.android.com `tools/adb`, `training/tv/accessibility` | page as of 2026-12-14 | CC-BY 2.5 / Apache-2.0 | reported | P1-1 `screencap -p`, `font_scale` |

## Lumeni 5.1.0 re-read (2026-12-14)

| Source | Commit | License (as found) | Used for |
|---|---|---|---|
| YoussTech-Gn/lumeni-ux (renamed from YoussTech-Gn/lumeni) `docs/CONTRACTS.md`, `skills/lumeni/scripts/rules/web.mjs`, `copy_lint.mjs` | `c0f1ff9` | MIT | `family-map.json` re-checked: every mapped Lumeni id exists; new pair `a11y-paste-blocked` ↔ `web:paste-blocked`; `web:div-onclick` has no Provenia counterpart. Ownership table (§8a) gives Lumeni the accessibility and RTL findings when both run, which is what `--profile visual-only` does. |

## 5.0 research (read 2026-12-23)

Repositories were read as web pages on their default branch; no commit was recorded, so re-read before relying on a detail. No file was copied from any of them.

| Source | License (as found) | Finding and use |
|---|---|---|
| mankidev/antialgorithm | MIT | Name the default, then leave it for a reason from the project. Adopted in `brand-mark` and `graphic` |
| kaankiziltug/logo-design-skill | MIT, logo library excluded | One-line ideas, contact sheet, small-size test. Adopted; library not used |
| neonwatty/logo-designer-skill | MIT | Directions side by side. Adopted |
| fatihaydost/brand-identity-skill | MIT | Gate, warning and judgement apart; glyph coverage per language. Adopted |
| iart-ai/motion-skills | MIT | Probe the export, contact sheet of frames. Adopted in `media-audit` |
| kajisho5/ffmpeg-skill | MIT | Black, frozen and flat openings, loudness. Adopted, own implementation |
| Tejashmakwana/motionmaxxing | Apache-2.0 | Craft findings from launch videos. Restated as direction, without its percentages |
| robonuggets/gauntlet-loop | CC BY 4.0 | Blind critic. Adopted with changes; attribution in CREDITS.md |
| dhosruiasn/ui-tweaker-skill | not confirmed | Could not be opened. Nothing taken; no live tweaker was built |
| Design Tokens 2025.10, Format and Color modules | W3C Community Group report | Token validator. `$extends` is reported as unsupported |
| Netflix timed text guides, English and French | proprietary docs | 42 characters, 2 lines, 5/6 s to 7 s, 20 and 17 characters per second; French spacing |
| WCAG 2.2, 1.4.11, 2.2.2, 2.3.3 | W3C | Logos exempt from 1.4.11. 2.2.2 counts a repeating loop as lasting past five seconds. 2.3.3 is AAA and covers motion from interaction |
| Platform safe zones | secondary (primores.org) | Platforms publish zones for ads only. Dated data file, marked secondary |
| Loudness targets | secondary (forasoft.com) | No platform publishes an official number. -14 LUFS is a lead |
| Gmail clipping at about 102 KB | secondary (HubSpot) | Threshold in `email-audit` |
| arXiv 2406.07791 | preprint | Model judges prefer a position: swapped order and tie rule |
| arXiv 2510.08783 | preprint | Model judges of interfaces are reliable only for large differences: critic results stay leads |

Measured here: Simple Icons 16.41.0 (CC0). 3,478 icons through the static mark checks, 0 blocking failures. Path segments: median 44, 95th percentile 207, 99th 470; the complexity lead starts at 500. Of 290 rendered icons, 117 lost at least half of their parts at 16 px, 79 at 24 px and 51 at 32 px.

## 5.1 research (read 2026-12-23)

Sources behind the rules are P10 to P18 in `skills/provenia/references/sources.md`. Also read:

| Source | License (as found) | Finding and use |
|---|---|---|
| FFmpeg `aphasemeter` documentation (7.0 filter pages) | LGPL/GPL project | Mean phase from -1 to 1. Tested and not used, see below |
| *Designing with Sound*, Case and Day (O'Reilly, 2018), public pages | proprietary | Chapter titles only. Its numbers and lists were not seen, so none is quoted |
| MDN, `prefers-reduced-motion` | CC BY-SA | Describes motion only |
| dannyjpwilliams/ui-sound-design-skill | MIT | Turns descriptions into Web Audio code. Named as an option; nothing copied |
| langchain-ai/design-agent and whaleyxbt/claude-motion, sound skills | not stated on the page | Read for comparison; nothing copied |

Measured here with FFmpeg 6.1.1. "Fold" is the loss of the 300 to 3400 Hz band in LU when both channels are added; "phone" is the loss after a 200 Hz high-pass.

| Clip | aphasemeter mean | Fold | Phone |
|---|---|---|---|
| Inverted channel, 440 Hz | -1.00 | 54.5 | 0.3 |
| 1500 Hz inverted over 110 Hz in phase | +0.52 | 12.6 | 6.1 |
| 90 degree shift, 440 Hz | 0.00 | 3.1 | 0.4 |
| 60 Hz tone | +1.00 | 0.0 | 41.7 |
| 22 stereo clips from frozen-bubble-data and sound-theme-freedesktop (game music and interface sounds, some nearly identical) | not measured | 0.0 to 1.3 | 0.0 to 7.5 |
| 4 finished videos from the 4.1 comparison | not all measured | 0.0 to 1.3 | 1.5 to 2.2 |

The leads start at 6 (fold) and 10 (phone). No audio file from these packages is in the repository.

## 5.2 research (read 2026-12-23)

Measured here with FFmpeg 6.1.1. EBU R 128 measures loudness in blocks of 400 ms; for a shorter sound FFmpeg answers -70.0 LUFS, not `-inf`. A 60 ms tone at -14 dBFS reads -70.0, and -25.5 LUFS once 0.4 s of silence follows it.

| Sound | Result |
|---|---|
| 27 different files of sound-theme-freedesktop 0.8 | 6 are shorter than 0.4 s and all 6 read -70 LUFS without padding |
| First sample of those 27 | at least 29 dB under the peak in 26; -16 dB in a test signal |
| Last millisecond | at least 40 dB under the peak in 26; -7 dB in the same test signal |
| 80 ms tone at 60 Hz | 19 LU lost above 200 Hz |

`audio-edges` starts at 20 dB. Over the 27 files `--audio` gave three leads: the test signal's edges and two true peaks above -1 dBTP. Ten finished videos gave the same checks as version 5.1.0.

Read for guidance that lost its comparison (`evals/08`) and is not in the skill:

- [ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf) (1998): sound is noticed about 45 ms early or 125 ms late.
- [Brasel and Hagtvedt, "Living brands"](https://ideas.repec.org/a/spr/joamsc/v44y2016i5d10.1007_s11747-015-0449-2.html) (2016, abstract read): a logo's movement should fit the brand.
- Secondary pages on [Block, *The Visual Story*](https://cloud.wikis.utexas.edu/wiki/spaces/rtf318/pages/80021989): more contrast, more intensity. The book was not opened.

## 5.3 research (read 2026-12-23, version not released)

Repositories were read as web pages, partly through summaries; none was run and no file was copied.

| Source | License (as found) | Finding and use |
|---|---|---|
| carrapido/rob-janoff-design | MIT | Research, silhouette, "wink", three one-ink concepts. Used in a draft that lost the comparison; nothing kept |
| kaankiziltug/logo-design-skill | MIT, logo library excluded | Read again: scores one-line ideas, then builds three. The choice is made on words, as ours was |
| mankidev/antialgorithm | MIT | Read again: remembers recent moves so that they are not reused. Not adopted |
| DimPa1966/creative-director-skill | MIT | Over 20 creativity methods with weighted scores; excludes logos and shows no results. Not adopted |
| win4r/video-director | MIT | Publishes a small blind comparison with its limits. Nothing taken |
| Vincentwei1021/video-shotcraft | Apache-2.0 | 124 shot recipes. Not adopted: recipes pull brands together |
| Nutlope/hallmark | MIT | Separates faults that block from habits. Already so here |
| SeanLuis/inkset | PolyForm Internal Use | Not usable in another product. Nothing taken |
| febbhav/signs-of-ai-design | CC BY-SA 4.0 | Read only; no text taken |
| VisiBlends, CHI 2019 | paper | 5.67 successful blends for each pair of concepts with the tool, 0.55 without. The tool also searched and assembled, so the pattern alone is not what was measured |
| arXiv 2606.00875 | preprint | Simple calls for unusual ideas did better than SCAMPER and C-K prompts on novelty; automatic measures only |
| arXiv 2603.19087 | preprint | Far analogies raised originality in people, not in models on average |
| arXiv 2608.23705 | preprint | One model judge: creativity scores agreed weakly with people's |
| NN/g on an MIT AgeLab study of glance reading | article | Condensed type took 11.2% longer; lowercase took 26% longer than capitals. Single words. The outside brief had joined the two the wrong way round |

Seen in our own comparisons: the Dounia kettle whose handle is a wrench won; both Karité marks set objects side by side and were called not truly creative. Four marks and one judge.

## Mark types and video genres (read 2026-12-23)

Pages were read through a summarising tool. The first table holds the sources behind the lines that were tested in `evals/10` and withdrawn.

| Source | Finding | Read |
|---|---|---|
| Wheeler, *Designing Brand Identity*: [publisher's excerpt](https://catalogimages.wiley.com/images/db/pdf/9781119984818.excerpt.pdf), pages 48, 49 and 58. The rest of the book was not opened | No fixed rule for choosing a mark type; emblems are the hardest to read when small. Wheeler lists pictorial and abstract marks apart and no "combined" type: the five types here are Provenia's own grouping | 2026-12-23 |
| Haviv, ["When to Wordmark?"](https://www.printmag.com/branding-identity-design/when-to-wordmark-2/); [interview with Geismar](https://www.logodesignlove.com/tom-geismar-interview) | A short name starts from a wordmark; a symbol needs a reason, such as a long name or many units | 2026-12-23 |
| Bresciani and Del Ponte, ["New brand logo design"](https://ideas.repec.org/a/pal/jobman/v24y2017i5d10.1057_s41262-017-0046-4.html) (2017, abstract read) | Name with picture was rated more attractive than either alone for unknown brands. It disagrees in part with Haviv | 2026-12-23 |
| Dow et al., ["Prototyping Dynamics"](https://d.ucsd.edu/srk/papers/2011/PrototypingDynamics-CHI2011.pdf) (CHI 2011) | Sharing several designs led to better results than sharing one. 84 people and web banners, not logos | 2026-12-23 |
| [Meta-analysis of verbal redundancy](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Verbal-Redundancy-in-Multimedia-Learning-Environments/99900601157101842) (57 studies, abstract read) | Key words on screen instead of the whole narration, for explainers. Studies of learning | 2026-12-23 |
| [PBS on the Archival Producers Alliance guidelines](https://www.pbs.org/standards/blogs/standards-articles/archival-producers-alliance-develops-guidelines-for-ai-use-in-documentaries) | Tell viewers when documentary material is generated | 2026-12-23 |
| [Documentary modes](https://condor.depaul.edu/dtudor/DOCUMENTARY%20MODES.htm), DePaul University course page after Nichols. The book was not opened | A documentary may be carried by witnesses, by observation or by narration. The pace and sound columns of the genre table are DESIGNED | 2026-12-23 |

Read and not used as a rule:

| Source | Finding | Why not |
|---|---|---|
| Gvili et al. 2015, [news release](https://www.eurekalert.org/news-releases/854824) | Food shown in motion looked fresher and more appealing | [Mulier et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8469261) found no such effect in three experiments with 626 people |
| Cutting et al., [160 films, 1935 to 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3485803) | Shots became shorter in all five genres; short shots went with more motion in action films, not reliably in dramas | Gives no cutting speed for a genre, so none is stated |
| [Michigan telephone study](https://www.sciencedaily.com/releases/2011/05/110515122507.htm), 1380 calls | A moderate pace and short pauses went with more agreement | Survey calls, not videos |
| [Kinetic typography study](https://www.cs.usfca.edu/~byuksel/affectivecomputing/readings/papers4/kim2016.pdf), 20 people | The kind of movement mattered more than its speed | One two-letter word |
| [Google ABCDs](https://support.google.com/google-ads/answer/14783551?hl=en) | Early product, few competing elements, one call to action | The publisher sells the advertising; method not given |
| [Monks](https://monks.com/articles/craft-behind-commercial-how-tabletop-connects-physics-creativity) on food films | Few things in frame, movement chosen from what the food should feel like | Practice, not evidence; agrees with the withdrawn commercial row |

Block, *The Visual Story*, and Pearlman, *Cutting Rhythms*: only a few free lines were visible. No line rests on them.
