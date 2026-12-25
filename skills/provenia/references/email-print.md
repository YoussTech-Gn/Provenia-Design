# Email and print

Both leave the screen you control. A local check can find faults but cannot clear them, so the gate keeps each file at `UNVERIFIED_DRAFT` until the user records an outside check of that exact file.

## Record an outside check

Only the user can state it. Put their result in `proof.json`:

```json
"externalChecks": [{ "surface": "email", "path": "mail/launch.html", "sha256": "<hash from email.json>",
  "recordedBy": "user", "method": "Test send opened in Gmail on Android and Outlook on Windows", "result": "PASS", "date": "2026-12-23" }]
```

Editing the file changes its hash and the record no longer counts.

## Email

Classic Outlook on Windows lays out with Word's engine, and Gmail drops much of modern CSS. Design for the message to survive, not for equal pixels.

- Nested tables with `role="presentation"`, one column, `width="100%"` with `max-width: 600px`, critical styles inline. No flex, grid, float or positioning.
- Core message and button in live text. Many people read with images off.
- Every image: https address, `width` attribute, `alt` text (`alt=""` for decoration).
- Button: a padded table cell with a background colour and a real link.
- Set background and text colours together. Some clients invert colours, so avoid a dark logo on a transparent image.
- Keep the HTML under about 100 KB; Gmail cuts longer messages.
- One request per email. Subject and preview text are part of the design.

`provenia email-audit mail.html` checks this and saves pictures at 600 and 360 px, in dark mode and with images blocked. Then the user sends a test to the clients their audience uses.

## Print

Ask the printer first: finished size, bleed, colour profile, paper and file format. Their answer replaces the defaults below.

- Finished (trim) size exact; artwork continues 3 mm past it; text stays at least 5 mm inside.
- Images 300 ppi at printed size. Large posters seen from a distance can use less: pass `--min-ppi` and say why.
- Small text in one ink, not a mix of four. Bright screen colours lose strength in CMYK: show the user a proof, not a promise.
- Fonts embedded or outlined. Fine white lines on dark fields fill in.

```text
provenia print-audit poster.pdf --trim 297x420 --bleed 3
```

It reads page boxes, fonts, image resolution and output intent through Poppler; without Poppler the checks are `SKIPPED`. A browser's own PDF export has no bleed or output intent. WeasyPrint is one free tool that can write trim and bleed boxes from CSS. A pass is not PDF/X conformance: the printer's preflight decides.
