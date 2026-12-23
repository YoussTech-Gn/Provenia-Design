# Sources

Use current primary platform documentation during implementation. These sources support adopted rules; they do not count as inspection results. Keep the distinction intact: a source supports a rule; an executed check supports a result. Credited design ideas are listed in the repository's `CREDITS.md`, not here.

| ID | Source | Supports | Checked |
|---|---|---|---|
| P01 | [W3C: Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Text contrast thresholds and the relative-luminance contrast formula | 2026-12-02 |
| P02 | [W3C: Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | Controls and indicators | 2026-12-02 |
| P03 | [W3C: Inline markup and bidirectional text](https://www.w3.org/International/articles/inline-bidi-markup/index) | Bidi isolation (AR-08) | 2026-12-02 |
| P04 | [W3C: Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | 24 × 24 CSS px floor | 2026-12-12 |
| P05 | [React Native: I18nManager](https://reactnative.dev/docs/i18nmanager) | RTL swap and `forceRTL` (RN-01) | 2026-12-11 |
| P06 | [React Native: Layout props](https://reactnative.dev/docs/layout-props) | Start/end props (NW-01, NW-02) | 2026-12-11 |
| P07 | [Expo: Localization](https://docs.expo.dev/versions/latest/sdk/localization/) | `supportsRTL`, `supportedLocales` (EX-01) | 2026-12-11 |
| P08 | Björn Ottosson, "A perceptual color space for image processing" (2020) | OKLab conversion | 2026-12-11 |
| P09 | Robert Penner's easing equations; Matthew Lein's Ceaser | Lineage of the C2 candidate curves | 2026-12-11 |
| P10 | [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/) | Token file structure. A Community Group report, not a W3C Standard | 2026-12-23 |
| P11 | [W3C: Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) | Motion that starts by itself and lasts over five seconds | 2026-12-23 |
| P12 | [W3C: Audio Control](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html) | Sound that starts by itself and lasts over 3 seconds | 2026-12-23 |
| P13 | Netflix Timed Text Style Guides: [English](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-Timed-Text-Style-Guide), [French](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217351577-French-Timed-Text-Style-Guide), [Arabic](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215517947-Arabic-Timed-Text-Style-Guide) | Caption line length, duration, reading speed and marks | 2026-12-23 |
| P14 | [EBU R 128 v5.0](https://tech-qual.ebu.ch/files/live/sites/tech/files/shared/r/r128v5_0.pdf) (November 2023) | −1 dBTP limit and −23 LUFS broadcast target. It does not give −14 LUFS, which is common practice | 2026-12-23 |
| P15 | [US Copyright Office, AI report, part 2](https://www.copyright.gov/newsnet/2025/1060.html) (news release, January 2025) | In the United States, prompts alone do not make an output protectable. Other countries differ | 2026-12-23 |
| P16 | [Luffarelli, Mukesh and Mahmood, "Let the Logo Do the Talking"](https://sussex.figshare.com/articles/journal_contribution/Let_the_logo_do_the_talking_the_influence_of_logo_descriptiveness_on_brand_equity/23483705) (abstract read) | Glance test for little-known brands; the exceptions in the abstract route | 2026-12-23 |
| P17 | Interviews with [Chermayeff and Geismar](https://fastcompany.com/90154383/the-secret-to-great-logos-from-the-gurus-of-corporate-branding) and [Haviv](https://logogeek.uk/podcast/sagi-haviv/) | A mark identifies; the memory test in the abstract route. Their book *Identify* was not opened | 2026-12-23 |
| P18 | Secondary pages on [Bringhurst](https://webtypography.net/2.1.2) and [Müller-Brockmann](https://weandthecolor.com/grid-systems-in-graphic-design-begin-with-one-empty-line-and-this-1981-book-still-proves-it/213921) | Line length; the empty line between grid rows. The books were not opened | 2026-12-23 |
| P19 | Wheeler, *Designing Brand Identity*: [publisher's excerpt](https://catalogimages.wiley.com/images/db/pdf/9781119984818.excerpt.pdf), pages 48, 49 and 58. The rest of the book was not opened | No fixed rule for choosing a mark type; emblems are the hardest to read when small. Wheeler lists pictorial and abstract marks apart and no "combined" type: the five types here are Provenia's own grouping | 2026-12-23 |
| P20 | Haviv, ["When to Wordmark?"](https://www.printmag.com/branding-identity-design/when-to-wordmark-2/); [interview with Geismar](https://www.logodesignlove.com/tom-geismar-interview) | A short name starts from a wordmark; a symbol needs a reason, such as a long name or many units | 2026-12-23 |
| P21 | Bresciani and Del Ponte, ["New brand logo design"](https://ideas.repec.org/a/pal/jobman/v24y2017i5d10.1057_s41262-017-0046-4.html) (2017, abstract read) | Name with picture was rated more attractive than either alone for unknown brands. It disagrees in part with P20 | 2026-12-23 |
| P22 | Dow et al., ["Prototyping Dynamics"](https://d.ucsd.edu/srk/papers/2011/PrototypingDynamics-CHI2011.pdf) (CHI 2011) | Sharing several designs led to better results than sharing one. 84 people and web banners, not logos | 2026-12-23 |
| P23 | [Meta-analysis of verbal redundancy](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Verbal-Redundancy-in-Multimedia-Learning-Environments/99900601157101842) (57 studies, abstract read) | Key words on screen instead of the whole narration, for explainers. Studies of learning | 2026-12-23 |
| P24 | [PBS on the Archival Producers Alliance guidelines](https://www.pbs.org/standards/blogs/standards-articles/archival-producers-alliance-develops-guidelines-for-ai-use-in-documentaries) | Tell viewers when documentary material is generated | 2026-12-23 |
| P25 | [Documentary modes](https://condor.depaul.edu/dtudor/DOCUMENTARY%20MODES.htm), DePaul University course page after Nichols. The book was not opened | A documentary may be carried by witnesses, by observation or by narration. The pace and sound columns of the genre table are DESIGNED | 2026-12-23 |
