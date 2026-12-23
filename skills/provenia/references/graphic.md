# Graphics: posters, social images, slides, one-pagers

Read for any fixed-size visual. Surface `graphic`; evidence from `render --target graphic`.

## Before layout

Write three lines and keep them in the record:

1. **Message.** The one thing a person knows after two seconds.
2. **Structure.** What carries it: a cropped photo, one huge number, a type contrast, an empty field. Name the grid and where the eye lands first.
3. **Refusal.** What is left out.

Adjectives such as "modern" or "clean" are not a structure. Then name the default layout for this kind of piece (centred title on a gradient, three icons in a row, a glowing device) and choose something the content itself suggests. Load the brand files first (`references/brand-system.md`).

## Compose

- One dominant element. If two compete, make one of them at least twice as large or remove it.
- Two or three type sizes with clear jumps. On a social image, a short headline and one supporting line.
- Real photographs, real product, real numbers with units. No invented logos, quotes or figures.
- Text over a photo needs a calm area, a crop or a solid shape behind it. A faint shadow is not enough.
- A series shares its grid and signature and changes one thing at a time.
- Slides: one claim per slide, written as a sentence. A chart shows the claim; its title says it.

Image models draw backgrounds and objects. Lettering, logos and numbers are placed afterwards as real type and vectors.

## Type and grid

- Set the size and line height of the running text first. Build the grid from that line height: each module is a whole number of lines high, with one empty line between rows.
- Running text: 45 to 75 characters a line in one column, about 40 to 50 in several. This is for text people read, not for headlines or a two-line social image.
- Take the sizes from one ratio and keep it for the whole piece (DESIGNED).
- Align by eye after the grid: round shapes and quotation marks hang slightly outside the edge, and a triangle in a circle moves towards its point.
- A grid is broken once, on purpose, by the thing that matters most.
- Arabic type follows `references/arabic-rtl.md`.

## Build and check

Make an HTML or SVG artboard with an exact size. Mark the outer element `data-artboard` when it is not `body`. Mark a logo or product that must stay visible `data-key="logo"`. Mark type that is texture, such as a cropped giant letter, `data-decorative`; it is then not read as content, so never use it on words people need.

```text
provenia render --target graphic --size 1080x1350 --safe 60 post.html
provenia render --target graphic --preset vertical story.html
```

It checks the exact size, text and key elements off the artboard or outside the safe zone, clipped lines, missing fonts and glyphs, a blank board, words that are in the file but hidden in the picture, and contrast. Words written in CSS `content` cannot be measured, so the check is `SKIPPED`: put them in the markup. Lettering on a canvas is not read. Contrast over photos and gradients is measured on the painted pixels behind each line, at the worst 5%. `graphic-min-text` is a lead: text smaller than about 9 px when the piece is seen on a phone.

`--preset` holds safe zones for `tiktok`, `reels`, `shorts` and `vertical` (safe on all three). They are dated values in `assets/data/canvas-presets.json`, taken from advertising guidance; the platforms publish none for ordinary posts. Re-read the source before paid work.

List each finished file in `config.deliverables`. Then look at the PNG at the size people will see it, read every word aloud in its own language, and remove anything whose absence nobody would notice.

For paper, continue with `references/email-print.md`.
