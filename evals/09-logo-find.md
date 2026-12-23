# E12

**Status:** both rounds run on 2026-12-23. Criterion 1 `FAIL` twice; 5.3 was not released, so 5.2 stays the current version.

**Question:** does version 5.3 lead to more creative logos than version 5.2 that stay as clear, and to brands that are recognised without their logo?

**Capabilities given to the agent:** a shell with Node.js 22 and a browser. The same model, effort and tool list for both versions. A new context for every run.

**Briefs**

```text
1a. Use Provenia. Logo and one-colour version for Savane Propre, a new laundry that collects clothes at the door by motorbike and brings them back ironed. Nobody knows the brand yet.
1b. Use Provenia. Logo and one-colour version for Ruche Nord, a new cooperative of beekeepers who deliver honey to homes by bicycle. Nobody knows the brand yet.
1c. Use Provenia. Logo and one-colour version for Clairdroit, a new service that explains administrative letters in plain words over the phone. Nobody knows the brand yet.
1d. Use Provenia. Logo and one-colour version for Zuma, a new clothing label. Nothing else is known yet.
2a. Use Provenia. Four square social posts in French for Sanaa, a school of traditional dance: enrolment, a class, a teacher, a show. No logo exists and no photo is available.
2b. Use Provenia. Four square social posts in English for Tidewell, a shop that refills household products: opening, how it works, a price, a tip. No logo exists and no photo is available.
```

**Method:** as in [07](07-sound-and-logo-motion.md): one run per version and brief, the first finished result is kept, the order is hidden, and a person who did not run the agents chooses. For each logo two questions: which would you choose, and which is more creative. Tokens per run are recorded.

**Pass criteria**

1. 5.3 is chosen for at least three of four logos and called more creative for at least three of four.
2. The line about the signature leaves if 5.3 loses both sets of posts.
3. Logo guidance that fails gets one revision and new briefs. If it fails again, it leaves the release.

Six choices and one judge show a direction, not a statistic.

## Round 1, 2026-12-23

One run per version, order hidden, one judge who did not run the agents.

| Brief | Chosen | More creative |
|---|---|---|
| 1a Savane Propre | 5.3 | 5.2 |
| 1b Ruche Nord | 5.2 | 5.2 |
| 1c Clairdroit | 5.3 | 5.3 |
| 1d Zuma | 5.2 | 5.2 |
| 2a Sanaa posts | 5.3 | not asked |
| 2b Tidewell posts | 5.2 | not asked |

- Criterion 1 fails: 5.3 was chosen for two of four logos and called more creative for one of four.
- Criterion 2: one set each, so the line about the signature passed the rule without showing that it helps.
- The judge picked the second option in all six choices, and 5.3 stood second in three of them. A position habit cannot be told apart from taste in this round.

What the working files show for the two lost logos:

- 1b: the winning idea, a bee in profile that is the bicycle, was on the 5.3 sketch sheet too, crudely drawn. It was dropped for a bee seen head-on, which is neater and slower to read.
- 1d: 5.3 set the ordinary garments aside and folded a scarf into a Z. The winner was a plain T-shirt that is the Z.

So the sketching worked and the choosing did not. The revision keeps ordinary objects in play, asks for the side everyone knows, and redraws the best four before any is removed.

## Round 2 briefs

```text
3a. Use Provenia. Logo and one-colour version for Pain de Minuit, a new bakery that bakes at night and sells warm bread from midnight to dawn. Nobody knows the brand yet.
3b. Use Provenia. Logo and one-colour version for Petit Phare, a new service that helps children with homework by phone in the evening. Nobody knows the brand yet.
3c. Use Provenia. Logo and one-colour version for Nilo, a new barber shop for children. Nobody knows the brand yet.
3d. Use Provenia. Logo and one-colour version for Orsa, a new furniture maker. Nothing else is known yet.
```

Same method and criterion 1, revised 5.3 against 5.2. If it fails, the logo guidance returns to the 5.2 text.

## Round 2, 2026-12-23

| Brief | Chosen | More creative |
|---|---|---|
| 3a Pain de Minuit | 5.2 | 5.2 |
| 3b Petit Phare | 5.3 | 5.3 |
| 3c Nilo | 5.2 | 5.3 |
| 3d Orsa | no difference | no difference |

- Criterion 1 fails again: chosen for one of four, more creative for two of four. `brand-mark.md` returns to the 5.2 text.
- Over both rounds and eight logos: chosen 5.3 three, 5.2 four, one tie; more creative 5.3 three, 5.2 four, one tie. These numbers show no advantage for either text.
- For Orsa both versions drew the same idea, a bear in profile that is an armchair.

## Outcome

YoussTech chose to keep 5.2. The draft text, the `mark-sheet` command that drew sketches on one page, and the signature line stay in the history of pull request 32.
