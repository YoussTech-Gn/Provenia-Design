# Marks: logos, symbols, wordmarks, app icons

Read for any logo work. The delivered SVG belongs to surface `mark`; `mark-audit` produces its evidence.

## Decide before drawing

1. **Brief.** Exact name and spelling, script or scripts, audience, three real competitors, where the mark will be used most, and what must not change. Useful when the owner can say it: where the name comes from, marks they dislike, and a tagline that must sit with the mark. Ask only for what blocks the work.
2. **Name the default first.** Write down the mark most designers would draw for this category (a leaf for ecology, brackets for developer tools, a globe for travel). Leave it, for a reason taken from this product: its material, gesture, place, ritual or history. An unusual look without such a reason is a second default.
3. **Study the category.** Record what the competitors share. Marks are studied for structure and never copied.
4. **Write 8 to 10 one-sentence ideas** across at least two mark types that fit (table below). Keep three that differ in idea, not in colour. Each combines at most two devices. A container, a lid, a badge circle, leaves and a pattern each count as one.
5. **Swap test.** Put a competitor's name beside the mark. If nothing feels wrong, the idea is not specific enough.
6. **Glance test**, the default for a new or little-known brand. Someone who sees the mark for two seconds, without a caption, should name at least one thing the brand is or does. Being unusual never excuses being unclear: if the idea needs your sentence to be seen, redraw it or drop it. When the mark joins two things, both must be recognisable on their own, as drawn objects. A thing suggested only by gaps, cuts or cropping usually disappears.
   - **One picture leads.** The largest shape should already say what the brand is about. A second, smaller one may say where it comes from or what makes it different.
   - **Test each large part alone.** Hide the rest. If a part becomes a plain disc, box or blob that a stranger cannot name, give it the outline that object is known by, seen from its most typical side, or remove it.
7. **Abstract route.** Take it only when the user asks for an abstract mark, when people already know the brand, or when the product is tied to something they find unpleasant. The glance test then becomes a memory test: after one or two looks, can someone describe the mark or sketch it? If the sketch could be any company's, it fails. Say which route you took and why.
8. **Look for the find.** A clear picture of the product is the minimum, and a competitor could draw it too. Try at least three ways to make the idea do something: one line that belongs to two objects, a part of the product that takes the form of the gesture behind it, a letter that is also the thing, a familiar object caught at the telling moment. Keep the find only when both readings are still seen without help. If none survives, deliver the clear picture and say so. Clarity wins over cleverness.

A new brand never shows its symbol without its name. An app icon comes from the symbol or one letter, never from a shrunken wordmark.

Colour and shape have no universal meanings. Treat a cultural reading as a hypothesis for people from that audience to confirm.

**Mark types.** Leads, not rules; many marks mix them.

| Type | Fits when | Avoid when |
|---|---|---|
| Wordmark | The name is short and distinctive, or a parent name stands over many units | The name is long or must live in a small square |
| Letterform | An app icon or avatar does much of the work | The brand is new and the letter says nothing about it |
| Symbol | The name is long, or many units share one identity | The brand is new and its name will not stand beside it |
| Combined | The brand is new: the picture explains, the name identifies | The name is memorable alone; a picture is one more thing to learn |
| Emblem | It is seen large: signs, packaging, uniforms | It is seen mostly on phones, unless a simpler small version exists |

## Direction checkpoint

Before refining a vector or running `mark-audit`, show three rough one-colour directions across the types that fit. For each: its type and why it fits in one line, its small size, one honest weakness. Recommend one, then stop and wait for the choice. Draw all five types only when the user asks for all five. Go on without waiting only when the user has told you to decide or nobody can answer, and say so.

## Draw

- Start in one flat colour. Colour may add to a silhouette that works; it cannot repair one that does not.
- Spend the second colour on the part that carries the meaning. Splitting one object into two colours makes people see two objects.
- Use a clean `viewBox`, a few deliberate nodes, `fill-rule="evenodd"` for counters, and paths instead of live text.
- Correct by eye after geometry: round and pointed forms overshoot the baseline slightly; horizontals are a little thinner than verticals; centring is optical, not by bounding box.
- **Symbol and wordmark are one drawing.** Compare several typefaces beside the finished symbol, not alone, and choose by measured kinship: stem against the symbol's main stroke, the same kind of corner and stroke ending, similar width and curve tension. Then adjust letters where the two still disagree. Align the symbol to the baseline, x-height or cap height, and make neither look like a caption for the other. A correct font that shares nothing with the symbol is a fault, even when it is easy to read.
- Letters: keep them legible as letters first. Check spacing of every pair in the wordmark. In French names keep accents, cedillas and ligatures, also in capitals (É, Ç, Œ), and give them room in the line.
- Connected scripts such as Arabic keep their joins, dots and proportions. Applies only when the brand uses one.
- An image model may help explore. Redraw the chosen idea as vectors; never deliver an auto-trace. Never trust lettering drawn by an image model.

## Check with the tool

`provenia mark-audit logo.svg` (add `--background "#111111"` for a reversed version). Look at the contact sheet it writes, revise, run it again. Drawing SVG without looking at it is guessing.

| Result | Meaning |
|---|---|
| `mark-svg-valid`, `mark-viewbox`, `mark-live-text`, `mark-raster`, `mark-active-content`, `mark-visible`, `mark-clipping` | Blocking: the file breaks, changes or disappears somewhere |
| `mark-contrast` | 3:1 on the stated background. A Provenia policy; WCAG exempts logos |
| `mark-one-colour` | Lead: parts are separated only by colour, so draw the one-colour version on purpose |
| `mark-small-size` | Lead: at 16 px at least half of the parts vanish or fuse |
| `mark-effects`, `mark-colours`, `mark-complexity` | Leads: gradients, many colours, very many nodes |

About four in ten published brand icons fail the 16 px lead, so it is not a fault in itself. It says the mark needs a simplified small version: fewer parts, wider gaps, heavier strokes.

Then do the test of your route on the one-colour symbol alone. For the glance test, look at it at about 120 px. If a fresh helper that has not seen the brief is available, show it only that picture and ask what it sees and what such a company might do. Otherwise write down the first three nouns a stranger would say. If the subject of the brand is not among them, return to the drawing. For an abstract mark, ask the helper to describe it from memory instead, and compare the answer with the drawing. This is an opinion, not evidence.

The tool cannot see accidental readings, similarity to another brand or whether an idea is good. Read the mirrored and blurred rows of the sheet, compare it beside the competitors at equal size, and label the opinion as a reviewer assessment.

## Kit

Build only what the brief needs, usually: main lockup, stacked lockup, symbol, small version, and each in full colour, one colour and reversed. Put every delivered SVG in `config.deliverables`. State clear space in units of the mark, the minimum size, and what not to do. Keep the symbol and the name in separate named groups in the SVG, so that the mark can be animated later. Record colours as tokens (`references/brand-system.md`).

Mockups use the approved vector placed unchanged. A generated scene must not redraw it.

## Say at handoff

- No trademark clearance was made. The owner needs a search in their own registry and markets before launch.
- Which fonts the wordmark came from and what their licences allow.
- Which parts were machine-generated. Copyright in such work differs by country; that is a question for a lawyer there.

The default-first step and the habit of testing marks on a size sheet were learned from antialgorithm (MIT) and logo-design-skill (MIT).
