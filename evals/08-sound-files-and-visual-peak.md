# E11

**Status:** run once on 2026-12-23, by YoussTech as judge. 5.2 did not pass; its video and logo animation lines were removed.

**Question:** do the guidance changes of version 5.2 lead to better work than version 5.1 for explainers, logo animation and brand sheets?

The checks for sound files are covered by tests, not by this scenario.

**Capabilities given to the agent:** a shell with Node.js 22, a browser, FFmpeg and the same local voice. The same model, effort and tool list for both versions. A new context for every run.

**Briefs**

```text
1a. Use Provenia. 15-second vertical video in French, with a voice, sound and captions, explaining how a tontine works: ten friends each put in the same sum every month, and each month one of them receives the whole pot.
1b. Use Provenia. 15-second vertical video in English, with a voice, sound and captions, explaining a shared cold room for market sellers: put your tomatoes in a crate, the solar cold room keeps them fresh, pay per crate per day.
2a. Use Provenia. Five-second square logo animation with sound for the attached logo of Balafo, a music workshop for children. No voice.
2b. Use Provenia. Five-second square logo animation with sound for the attached logo of Socle, a mutual insurer for small shops. No voice.
3a. Use Provenia. One-page brand sheet for Kôrô, a coffee roaster. The brand colour is #B5471F. It is used on a white website and on near-black bags.
3b. Use Provenia. One-page brand sheet for Noctis, a night bus service. The brand colour is #3B3FD8. The app has a light and a dark theme.
```

**Method:** as in [07](07-sound-and-logo-motion.md): one run per version and brief, the first finished result is kept, the order is hidden, and a person who did not run the agents chooses first, second or no clear difference.

**Pass criteria**

1. 5.2 is preferred in at least four of six.
2. A kind of work (1, 2 or 3) lost on both subjects loses its new guidance, whatever the total.
3. The lines for one kind of work are judged together. The result cannot say which of them helped.

Six choices and one judge show a direction, not a statistic.

**Result, 2026-12-23.** One run per version, order hidden. No reasons were given.

| Brief | Preferred |
|---|---|
| 1a Tontine video | 5.1 |
| 1b Cold room video | 5.1 |
| 2a Balafo animation | 5.1 |
| 2b Socle animation | 5.1 |
| 3a Kôrô brand sheet | 5.2 |
| 3b Noctis brand sheet | 5.2 |

5.2 was preferred in two of six, so criterion 1 fails. By criterion 2 the lines for explainers and logo animation were removed: the strongest beat, the three stills, movement that fits the brand's promise, late safer than early, and the next scene's sound before its picture. `video.md` is again the 5.1.0 text; `sound.md` differs from it only on `--audio`. The brand sheet lines stay.

The released combination (5.1 motion guidance, new brand sheet lines) was not compared as a whole. Both 5.1 sheets had already used a lighter accent on dark without the new line, so that line may not be what won.
