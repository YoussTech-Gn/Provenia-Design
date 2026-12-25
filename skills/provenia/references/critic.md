# Blind critic

Use in Full tier, or when quality is disputed. The maker of a design knows how hard it was and grades it kindly. A reviewer who does not know which picture is whose is harder to please.

## Choose the bar

A named, real, published piece that does the same job; one you can open and capture at the same size as yours. "Award-winning design" is not a bar. If nothing qualifies, skip the critic and say so. The reference sets the level of craft, never the look: a candidate that copies its palette, layout or shapes has failed, whatever the critic picks.

## Run

1. Capture both as PNG at the same size, with names and logos covered when they give the answer away.
2. `provenia critic prepare --candidate ours.png --reference bar.png`. It removes file metadata and builds two folders with the sides swapped.
3. Give the brief, `ask.md` and one folder to a reviewer with a fresh context: a person, or a new agent session that has not seen the work. Use a new context for the second folder. Without a fresh context, do not run this; judging your own work under a new name is not a review.
4. The reviewer answers A or B for fit, craft and impact, and names what they see. No scores.
5. `provenia critic judge --round 1 --verdicts answers.json`.

The same picture must win from both sides. An answer that changes with the side is a tie, because model judges are known to prefer a position. They are also least reliable when two designs are close, which is where you want them most: read a near-tie as "no clear difference".

## Use the result

Fix what the reviewer named, then run one more round. After three rounds stop and show the user both versions and the remaining trade-off. Critic checks are leads. They never raise or lower the gate state, and the handoff calls them opinions, not tests with users.

## Compare in detail

When the user wants to know why a reference feels better, compare these one at a time, with measured values where a tool can give them: letter spacing, line height and measure, size and weight jumps, surface steps, shadows and borders, how often the accent appears, radii, empty space and grouping, whether decoration competes with the product, contrast.

The blind side-by-side idea comes from gauntlet-loop by Jay E, RoboNuggets (CC BY 4.0), after a technique by Matt Shumer. The swapped order, tie rule and round limit are ours.
