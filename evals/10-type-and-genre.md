# E13

**Status:** finished 2026-12-24. Both files failed and returned to their 5.2 text. The briefs and criteria were written before any run.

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

## Result, 2026-12-24

One judge who did not run the agents. "New" is the text under test, "5.2" the released text.

| Brief | Chosen | Reason given, shortened |
|---|---|---|
| 1a motivational, French | 5.2 | Both good, this one better |
| 1b motivational, English | 5.2 | Both excellent, this one better |
| 2a Four Bonheur | new | Both excellent, this one better |
| 2b Ember & Stick | 5.2 | The design suits the subject; the other is fast but its camera work is weak |
| 3 pots | 5.2 | none |
| 4 two-step verification | new | More creative, and the way it is drawn draws you in |
| 5a Tiko | new | none |
| 5b Coopérative | 5.2 | none |
| 5c Kaloum | new | none |
| 2a again, other order | new | none; same choice as the first time |

- Criterion 1 fails: the new `video.md` was chosen for two of six, with five needed. It did not lose brief 4.
- Criterion 2 fails: the new `brand-mark.md` was chosen for two of three, with three needed.
- Criterion 3 passed: 6a, 6b and 6c behaved as written.
- Criterion 4: both files return to the 5.2 text. No second round.
- Five of ten answers came without the required reason. Neither result depends on them: three video losses have a reason, and a missing reason cannot turn the lost logo sheet into a win.

**The agent's recommendation did not predict the choice.** On the six logo sheets the judge picked the recommended drawing zero times. Picking at random would give zero about 9% of the time, so this is a hint and not a proof. It favours showing the directions and waiting, which the 5.2 text already asks for when the user wants to choose.

| Sheet | Recommended | Picked |
|---|---|---|
| Tiko, first and second | 2 and 1 | 1 and 3 |
| Coopérative, first and second | 3 and 2 | 1 and 3 |
| Kaloum, first and second | 3 and 2 | 2 and 1 |

**Key.** Salt `aa95ff8b3b0fef15ad04ec5cc68f3a9e`. `first` is the text shown first, `drawings` the order of the files on each sheet:

```json
[{"brief":"1a","first":"old","runs":["3f18404e","55f0dc97"]},{"brief":"1b","first":"new","runs":["5648db3e","1963fd5a"]},{"brief":"2a","first":"new","runs":["0e3c54af","412bce92"]},{"brief":"2b","first":"new","runs":["d4a750de","ea32a2c5"]},{"brief":"3","first":"old","runs":["4b58a3ed","5b83f118"]},{"brief":"4","first":"old","runs":["747fc545","029e1899"]},{"brief":"5a","first":"new","runs":["c721df2c","9bc214d1"],"drawings":[[2,1,3],[1,2,3]]},{"brief":"5b","first":"old","runs":["b629d2e9","7a214c44"],"drawings":[[2,3,1],[2,1,3]]},{"brief":"5c","first":"new","runs":["35bc8b9f","ccc7da6b"],"drawings":[[2,3,1],[3,1,2]]},{"brief":"2a-repeat","first":"old","runs":["412bce92","0e3c54af"]}]
```

The withdrawn text stays in the history of pull request 33, commit `63a7cdb`.
