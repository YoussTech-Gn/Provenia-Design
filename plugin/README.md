# Provenia

A design skill for Claude: websites, apps, UX reviews, design systems, logos, brand identity, posters, social posts, email, print, video and sound. It studies your references, builds one original identity from them, and checks the result with scripts. Work is called verified only when the evidence supports it.

Samples and the full documentation: [Provenia-Design](https://github.com/YoussTech-Gn/Provenia-Design).

## Use it

Ask Claude for the design work you need, for example:

- "Use Provenia to design a landing page for my bakery."
- "Use Provenia to audit this screen and fix what fails."
- "Use Provenia to make a logo and a brand sheet."

Provenia is a set of instructions and checking tools, not an image or video generator. Claude makes the files with the tools it has.

## What it runs, reads and sends

- **Scripts.** Claude runs `skills/provenia/scripts/provenia.mjs` with Node.js 22 or newer. The scripts have no npm dependencies and install nothing.
- **Programs already on your computer, only when a check needs them.** Chrome, Chromium, Edge or Playwright for web pages, Poppler for PDF, FFmpeg for video and sound, `adb` for Android screens, Git to list changed files. A missing program means a skipped check, reported as skipped.
- **Files.** Results are written in your project, in a `.provenia/` folder and in the output paths you give.
- **Network.** `ref add` downloads a reference image from the address you give it. `render` and `extract-url` open the address you give them in that browser. Local files are served on `127.0.0.1` during the check.
- **Data.** There is no account, API key or telemetry, and the scripts do not upload your work.

MIT license. This branch is built from the `main` branch: send changes there.
