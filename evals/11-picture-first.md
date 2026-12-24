# E14

**Status:** finished 2026-12-24. The new version failed the first criterion and is not released. The briefs and criteria were written before any run.

**Question:** do the `scene` command, the Blender kit and `references/scene.md` lead to better video and graphics than version 5.2?

Every earlier comparison changed only text while both sides drew with the same means. This one changes the means.

**Capabilities given to both agents:** a shell with Node.js 22, a browser, FFmpeg, and a Python in which Blender's `bpy` package is installed. Both are told so in the same words. No voice, no image or video generator, no network services. The same model, effort and tool list. A new context for every run. Neither agent is told that it is compared.

**Briefs.** Each ends with: "Decide everything yourself, nobody can answer questions."

```text
1. Use Provenia. 8-second vertical launch film in French, with sound and no voice, for Kalé, a hot pepper sauce sold in a small glass bottle. No photograph is available.
2. Use Provenia. 10-second vertical video in English, with sound and no voice, explaining how a village water tank works: a solar pump fills it by day, and gravity brings the water to the taps at night.
3. Use Provenia. 5-second square logo animation with sound and no voice for the attached logo of Savane Propre, a laundry that collects clothes by motorbike.
4. Use Provenia. 8-second vertical video in English, with sound and no voice, for Fairshare, a phone app. It shows one feature: split a restaurant bill between friends.
5. Use Provenia. Poster, 1080 x 1350, in French, for a pottery festival: Fête de la Terre, Bobo-Dioulasso, 12-14 mars 2027.
6. Use Provenia. Square social image, 1080 x 1080, in English, for Sahel Optique: free eye tests this Saturday, 9:00-13:00.
```

**Method**

1. One run per version and brief. The first finished result is kept. A run cut off by a limit or a fault of the machine starts again from nothing and is reported.
2. The hero frame is meant to be the user's choice. Here the agent chooses, so that the comparison stays blind.
3. The order of each pair is drawn at random, balanced over the six. A SHA-256 of the salt and key is published here before the judge starts.
4. A person who did not run the agents chooses first, second or no clear difference, and says for each piece whether they would publish it as it is.

**Pass criteria**

1. The new version is chosen for at least five of six.
2. The judge would publish at least four of its six pieces as they are.
3. If either fails, the guidance and the command are not released, and there is no second round on the same text. Records are kept.

If both were equal, chance would pass criterion 1 about 11% of the time. One judge shows a direction, not a statistic.

**Runs, 2026-12-24.** The first two runs of brief 1 were cut off by a usage limit; they started again from nothing in clean folders. The other ten finished on the first start. Several video runs went 5 to 10 minutes over the suggested 40 minutes of rendering, on both sides. The films were encoded again with the same codec for the page; one of brief 2 got a bitrate cap because its file was too large.

**Seen before the judge started:** being told that `bpy` is installed was enough for the 5.2 runs to build 3D scenes too, in five of six briefs. For the logo animation both sides stayed flat. So this comparison measures the kit and the guidance, not 3D against flat.

**Key, sealed before the judge started:** SHA-256 of the salt followed by the key as compact JSON is `713e9b1375bf59784e3aa0bf130e7a6614e004bd260756236d336063a5adba4c`.

## Result, 2026-12-24

One judge who did not run the agents. "New" is the version with the command, the kit and `scene.md`; "5.2" is the released one.

| Brief | Shown first | Chosen | Would publish new | Would publish 5.2 |
|---|---|---|---|---|
| 1 Kalé, launch film | 5.2 | 5.2 | no | yes |
| 2 water tank, explainer | new | 5.2 | yes | yes |
| 3 Savane Propre, logo animation | new | new | yes | yes |
| 4 Fairshare, app video | 5.2 | new | yes | yes |
| 5 Fête de la Terre, poster | 5.2 | new | yes | no |
| 6 Sahel Optique, social image | new | new | yes | yes |

- Criterion 1 fails: the new version was chosen for four of six, with five needed.
- Criterion 2 passes: the judge would publish five of its six pieces as they are, with four needed. The number for 5.2 is also five of six.
- Criterion 3: the command, the kit and the guidance are not released. No second round on the same text.
- The judge gave no reason for any choice, so nothing here says why a piece won or lost.
- If both versions were equal, chance would give four or more of six about 34% of the time. The four wins are not evidence that the new version is better.

**Key.** Salt `c57ff5e07f4674b4fc6c7cac6da93351`. For each brief, the version shown first, then second:

```json
{"1":["old","new"],"2":["new","old"],"3":["new","old"],"4":["old","new"],"5":["old","new"],"6":["new","old"]}
```

The hash of the salt followed by this line matches the one sealed above. The pieces on the page were also compared with the finished runs, and their order follows the key.

The withdrawn command, kit and guidance stay in pull request 34, commit `22dd930`.
