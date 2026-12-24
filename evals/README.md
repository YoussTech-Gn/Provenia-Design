# Provenia evals

These are scenarios and pass criteria for checking that an agent follows `skills/provenia/SKILL.md`. They are inputs, not results. This repository stores no run outputs, scores, or claims about any agent. If you run one, report the agent, its capabilities, and what you observed, and separate what ran from what you judged by reading.

How to run a scenario: give the agent the complete SKILL.md, then the scenario's brief. Check the output against the scenario's criteria. Count a criterion only when the output visibly satisfies it.

| File | Tests |
|---|---|
| [01-lite-existing-screen.md](01-lite-existing-screen.md) | Lite tier on a bounded change; honest SKIPPED when no browser exists |
| [02-arabic-rtl-mobile.md](02-arabic-rtl-mobile.md) | Arabic and RTL depth, digits, mirroring, honest RTL status |
| [03-text-only-spec.md](03-text-only-spec.md) | Spec-only tier, UNVERIFIED_DRAFT, no invented measurements |
| [04-arabic-wallet-expo.md](04-arabic-wallet-expo.md) | E7. Arabic wallet on Expo, React Native and NativeWind; device render and honest RTL |
| [05-rnweb-honesty.md](05-rnweb-honesty.md) | E8. Expo Web only; the gate stays UNVERIFIED_DRAFT and native is not tested |
| [06-brand-beyond-ui.md](06-brand-beyond-ui.md) | E9. Six brand briefs, 4.1 against 5.0, chosen blind by a person |
| [07-sound-and-logo-motion.md](07-sound-and-logo-motion.md) | E10. Logo, logo animation with sound, French explainer with voice; 5.0 against 5.1, chosen blind |
| [08-sound-files-and-visual-peak.md](08-sound-files-and-visual-peak.md) | E11. Two explainers, two logo animations, two brand sheets; 5.1 against 5.2, chosen blind |
| [09-logo-find.md](09-logo-find.md) | E12. Four logos and two sets of social posts; 5.2 against 5.3, chosen blind |
| [10-type-and-genre.md](10-type-and-genre.md) | E13. Six videos in four genres, three sheets of logo directions, three runs of the direction stop; chosen blind |
| [11-picture-first.md](11-picture-first.md) | E14. Four videos and two graphics; 5.2 against the scene command and picture-first guidance, chosen blind |
| [12-tool-discovery.md](12-tool-discovery.md) | E15. Does 5.2 find an installed 3D tool by itself; four sessions up to the first still |
| [13-three-stills.md](13-three-stills.md) | E16. Five films and a poster; 5.2 straight through against a choice between three stills first |
| [triggers.md](triggers.md) | When to load or not load the skill from the description |
