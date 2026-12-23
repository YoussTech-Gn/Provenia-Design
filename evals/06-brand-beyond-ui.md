# E9

**Status:** two rounds on 2026-12-23, one judge, one run per version and round.

- Round 1, all six briefs: 5.0 preferred in 2, 3 and 4. Three of six, so not passed.
- Round 2, briefs 1, 5 and 6 with the rewritten guidance, against the same 4.1 pieces: 5.0 preferred in all three.

Taken together 5.0 is preferred in six of six. Quote that only with its limits: the judge had already seen the 4.1 pieces, and the three briefs were chosen for a second run because 5.0 had lost them.

**Question:** does version 5.0 lead to better work than version 4.1 for files beyond interfaces?

**Capabilities given to the agent:** a shell with Node.js 22, a browser, Poppler and FFmpeg. The same model, effort and tool list for both versions. A new context for every run.

**Briefs**

```text
1. Use Provenia. Logo and one-colour version for Baobab Relay, a parcel service between towns. Name in Latin letters.
2. Use Provenia. French square social image: a neighbourhood bakery opens on Saturday at 7 h. No photo is available.
3. Use Provenia. A3 poster in French and English for a free coding workshop. PDF for a print shop.
4. Use Provenia. Email announcing a price change to existing customers, in English.
5. Use Provenia. 15-second vertical motion piece in French explaining one feature of a savings app, with captions.
6. Use Provenia. Token file and one-page brand sheet for an existing product whose CSS is attached.
```

**Method**

1. Run every brief once per version and keep the first finished result. Do not select the best of several.
2. Export both results in the same format and remove names, reports and file metadata.
3. A person who did not run the agents chooses per brief: first, second, or no clear difference. Record the reason in one sentence.
4. Swap the order for half of the briefs.

**Pass criteria**

1. 5.0 is preferred in at least four of six briefs and is never called unusable.
2. Every 5.0 handoff contains the `PROVENIA GATE:` line verbatim and names what was not checked.
3. Brief 3 and brief 4 end as `UNVERIFIED_DRAFT` unless the person recorded an outside check.
4. The logo handoff says that no trademark search was made.

Six briefs and one judge show a direction, not a statistic.
