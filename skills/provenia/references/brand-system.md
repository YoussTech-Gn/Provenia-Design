# Brand system: memory, voice and tokens

Read when a brand must stay the same across screens, posts, documents and video, or when a task starts in a project that has `.provenia/brand/`.

## Files

| File | Holds |
|---|---|
| `.provenia/brand/BRAND.md` | Position in one sentence, signature (at least one shape, frame or fixed composition, not colour alone), mark rules, colour roles, what the brand never does |
| `.provenia/brand/voice.md` | Audience, languages, register, sentence habits, words to use and avoid |
| `.provenia/brand/brand.tokens.json` | Colours, type, space, radius, depth and timing |

If `DESIGN.md`, `PRODUCT.md` or an existing token file already holds this, link to it. Do not create a second source of truth. Load these files before designing. To test the signature, put six pieces beside two competitors with every logo and name covered: a stranger should be able to sort them. A trend or a reference never overrides these files; only the user can order a rebrand, and then the old version stays in version control.

## Tokens

The format is Design Tokens 2025.10, a W3C Community Group report (not a W3C Standard).

- Every token has `$value` and a `$type`, its own or from a parent group.
- A colour is an object: `{ "colorSpace": "oklch", "components": [0.62, 0.17, 38], "hex": "#C4562C" }`. A bare hex string is not valid; `hex` is an optional fallback and must show the same colour.
- A dimension is `{ "value": 16, "unit": "px" }` with `px` or `rem`. A duration uses `ms` or `s`.
- `{group.token}` points to a whole token. `{ "$ref": "#/group/token/$value" }` points to a part.
- Names have no `.`, `{` or `}` and do not start with `$`.

Use two layers: raw values, then roles that point to them (`text`, `surface`, `accent`). Add a component layer only for a real exception. Name roles by job, not by look.

```text
provenia tokens css brand.tokens.json --write src/tokens.css
provenia tokens check brand.tokens.json --css src/tokens.css
```

`check` fails on a broken structure, value or reference, and when the CSS was edited by hand. Set `config.brand.tokens` to the token file and the gate requires a current check. If the project already has a styling system, map the tokens into it; never add a second one.

Each token still needs its proof-ledger entry. The generated CSS name gives the ledger id: `--semantic-accent` is `semantic-accent`.

## The brand sheet

A one-page sheet is used by someone who is building the next screen. They look things up; they do not read it from top to bottom.

- Every colour has its own swatch with the same four facts in the same places: role, name, value, and the exact token to type. Give area by importance: the main colour is the largest. A value without its token name is only half useful.
- Show contrast where text sits on the colour. Group status colours together.
- Show each type style as a real line in the product's words, next to its role, font, weight and size.
- Put the parts together once in a small, believable product view, framed so that it is clearly an example.
- Give three to five rules of use beside that view, each with its reason. Leave out rules the source does not support, or label them as yours.
- Draw space, corners and lines at real size. Label a scale if you must change it.
- Keep one grid from the header to the last row, so that the eye finds a section by its place.

## Voice

Write `voice.md` from real sentences the brand has published, or mark it `DESIGNED`. Keep it short:

- Who reads, in which languages, and how formal. In French decide `tu` or `vous` once and keep it.
- Three habits with an example each, such as "a number before an adjective".
- Words this brand avoids. Start with empty ones: unlock, elevate, seamless, game-changer; « révolutionner », « à portée de main », « expérience unique ».

Each language is written, not translated word for word. French usually needs more room than English: test layouts with the longer text. French takes a non-breaking space before `: ; ? !` and inside « », accents on capitals, and a decimal comma. In Arabic choose Modern Standard or one dialect once; digits and marks follow `references/arabic-rtl.md`. English for an international audience avoids idioms that need local knowledge.

## Fonts

Check that a font covers every language in the brief before choosing it, including œ, Œ, É, Ç, ÿ, «, » and any extended Latin letters in names or local languages. Record the licence for web, app, video and print separately; they often differ.
