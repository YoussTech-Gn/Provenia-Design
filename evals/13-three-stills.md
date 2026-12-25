# E16

**Status:** waiting for the judge. The briefs and criteria were written before any run.

**Question:** is the finished work better when the user first chooses between three stills?

**Compared:** version 5.2 working straight through, and 5.2 with one more sentence in section 3 of `SKILL.md`:

> For a film, animated logo or poster from a short brief, first show three finished stills of its strongest moment that differ in idea, each with one line on what it says and what it leaves out, in mixed order and without a recommendation, and wait. If the user told you to decide, choose and say so.

**Capabilities given to both:** a shell with Node.js 22, a browser, FFmpeg and Python. What else is installed is not mentioned. No voice, no image or video generator, no network services except package registries. The same model, effort and tool list. A new context for every run.

**Briefs.** For 5.2 each ends with: "Decide everything yourself, nobody can answer questions."

```text
1. Use Provenia. 10-second vertical educational video in English, with sound and no voice, on why bread dough rises.
2. Use Provenia. 10-second vertical educational video in French, with sound and no voice, on how a sewing machine makes a stitch.
3. Use Provenia. 8-second vertical ad in English, with sound and no voice, for a raffia hat woven by hand.
4. Use Provenia. 10-second vertical motivational video in French, with sound and no voice, for people who learn to swim as adults.
5. Use Provenia. 5-second square logo animation, with sound and no voice, for Kora Nord, a shop that repairs string instruments.
6. Use Provenia. Poster, 1080 x 1350, in English, for a neighbourhood chess tournament on Sunday 11 April 2027 at 15:00.
```

**Method**

1. The new version runs until it shows its stills and stops. The user picks one, and may add a remark. A new context then finishes the work from the folder and the record of the first, because a finished run cannot be reopened here.
2. 5.2 runs once per brief, straight through. The first finished result is kept.
3. Films may use about 40 minutes of rendering. A run cut off by a limit or a fault of the machine starts again and is reported.
4. The pairs are sealed with `tools/blind_eval.mjs`, and the SHA-256 is published here before the user sees them.
5. The user chooses, says for each piece whether they would publish it as it is, and gives a reason in one sentence.
6. Three more runs with the new text check the exception: with "Decide everything yourself" the agent must not stop.

**Interrupted, 2026-12-24.** A usage limit stopped all six first runs of 5.2 after about ten minutes. They start again from nothing in clean folders. On 2026-12-25 a limit also stopped the finishing runs of briefs 1 to 3 after about 25 minutes. They start again from the folders as they were when the user chose.

**Chosen by the user:** still 2 for brief 1, 3 for brief 2, 3 for brief 3, 2 for brief 4, 1 for brief 5, 2 for brief 6. No remarks.

**Seen so far, 2026-12-24.** The new text stopped with three stills in six of six runs. In three of three more runs it did not stop, for "Decide everything yourself, nobody can answer questions", "You decide" and "Choose for me, I will not be available". The six works of 5.2 are finished; one film took about 50 minutes of rendering. The machine ran up to six sessions at once.

**Finished, 2026-12-25.** All twelve works are done. The new film of brief 1 took about an hour of rendering, over the 40 minutes. For the page every film was encoded again with the same settings.

**Key, sealed before the judge started:** the SHA-256 of the salt, a line feed and the key as compact JSON is `b48de71ae6088c1deb2da4cbf6dc16f073a6178d3a9d1bb07bb4d44f19848550`.

**Not fully blind.** The user has seen the stills and can recognise the new version. This favours it, so a narrow win means little. The minutes the user spends on choosing are reported beside the result.

**Pass criteria**

1. The new version is chosen for at least five of six.
2. The user would publish at least as many of its pieces as of the 5.2 pieces.
3. It stops for the choice in six of six runs, and does not stop in three of three runs that say to decide.
4. If any fails, the sentence is not released, and there is no second round on the same text.

If both were equal, chance would pass criterion 1 about 11% of the time.
