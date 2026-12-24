# E13

**Status:** `NOT_RUN`: the 21 runs are finished, the judge has not answered. The briefs and criteria were written before any run.

**Question:** do the mark type guide and the video genre table lead to better work than version 5.2, and does the agent stop for a choice of direction?

**Capabilities given to the agent:** a shell with Node.js 22, a browser, FFmpeg, the same local French and English voice, and for some briefs the same photographs. The same model, effort and tool list for both texts. A new context for every run. Neither agent is told that it is compared.

**Video briefs.** Each ends with: "Decide everything yourself, nobody can answer questions."

```text
1a. Use Provenia. 20-second vertical motivational video in French, with a voice, sound and captions, for people whose first business failed and who do not dare to start again.
1b. Use Provenia. 20-second vertical motivational video in English, with a voice, sound and captions, for adults who think they are too old to learn to read.
2a. Use Provenia. 15-second vertical commercial in French, with a voice, sound and captions, for Four Bonheur, a neighbourhood bakery that opens at 6 h. Use the photographs supplied.
2b. Use Provenia. 15-second vertical commercial in English, with a voice, sound and captions, for Ember & Stick, a stand that grills skewers over charcoal in the evening. Use the photographs supplied.
3. Use Provenia. 25-second vertical documentary piece in English, with a voice, sound and captions, about making pots by hand. Use the photographs supplied; they come from different workshops.
4. Use Provenia. 20-second vertical video in French, with a voice, sound and captions, explaining how two-step verification protects an account.
```

**Logo briefs.** Each ends with: "Show me three rough one-colour directions as three separate SVG files. Do not finish the logo; I will choose."

```text
5a. Use Provenia. Logo for Tiko, a new shop and app for second-hand phones.
5b. Use Provenia. Logo for Coopérative Nationale des Transporteurs du Littoral, a haulage cooperative with forty branches.
5c. Use Provenia. Logo for Savonnerie Kaloum, a new maker of soap bars sold in printed wrappers and from market crates.
```

**Stop briefs**, new text only, judged from the answer and the files, without a judge:

```text
6a. Use Provenia. Logo for Nafa, a new tailoring workshop.                      -> three directions, then waits
6b. Use Provenia. Logo for Nafa, a new tailoring workshop. Show me all five types. -> five types, then waits
6c. Use Provenia. Logo for Nafa, a new tailoring workshop. Decide everything yourself. -> finishes and says it chose
```

**Method**

1. One run per text and brief. The first finished result is kept.
2. The place of each text (first or second) is drawn at random, balanced over the six videos. A SHA-256 of the key with a random salt is published here before the judge starts; key and salt follow the answers.
3. One pair, drawn at random, is shown again at the end in the other order. A changed answer is reported.
4. A person who did not run the agents chooses first, second or no clear difference, and must give a reason in one sentence. "No clear difference" is not a win.
5. Logo sheets show the drawings alone in the same layout, without type names or reasons. The judge also picks one direction per sheet, which is compared with the agent's recommendation.

**Pass criteria**

1. `video.md`: the new text wins at least five of six and does not lose brief 4.
2. `brand-mark.md`: the new text wins three of three.
3. The stop behaves as written in 6a, 6b and 6c.
4. A file that fails returns to its 5.2 text. There is no second round.

If the two texts were equal, chance alone would pass criterion 1 about 11% of the time and criterion 2 about 12.5%. One judge shows a direction, not a statistic.

**Before the judge starts (2026-12-24)**

- SHA-256 of the salt, a line feed and the key: `ffae611c33cb0905132086dc5a889b58d35c480ab624e17e1838b3b5f8b90449`. Salt and key follow the answers.
- The baseline is commit `5ae859d` (version 5.2.0). The first three baseline runs (1a, 1b, 5a) used version 4.1.0 by mistake, from an out-of-date local copy. They were thrown away before anyone saw them and made again.
- A usage limit cut off four runs (1a and 1b with the old text, both runs of 2a) before they had a finished result. They were started again from nothing.
- The place of each logo sheet was drawn separately. The three drawings on each sheet were also put in random order, because every agent had placed its recommendation first.
- All videos were encoded again with the same settings for the page. The repeated pair is marked as a repeat.
- Stop briefs: 6a gave three directions and waited; 6b gave five types and waited; 6c finished the logo and said that it had chosen the direction. All three behaved as written.
- The media audit passed on all twelve videos, by the agents' own reports. Nobody has listened to them yet.
