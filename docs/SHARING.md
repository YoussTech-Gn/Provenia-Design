# Sharing Provenia

Drafts you can paste. The short post covers everything Provenia makes; the longer one was written for version 4 and covers interfaces only. Add a star count, a user count, a quote or a logo only after that thing is real and you are willing to point at it. Posting is manual: this file does not submit anything.

## Short post (X, Threads, Bluesky)

```text
Provenia is a design skill for AI coding agents.

One skill for the whole brand: websites, apps, design systems, logos, posters, social posts, emails, print and videos. The agent studies your references, makes one original design, hands over the files, and says what it checked and what it could not.

https://github.com/YoussTech-Gn/Provenia-Design
```

## Longer post (LinkedIn, Reddit body)

```text
I built Provenia, a design skill that any coding agent can follow (Claude Code, Cursor, Codex, Gemini CLI and others).

What it does:
- studies the reference screens you give it and extracts a design language, without copying them;
- keeps a proof file: each design value is measured, derived, or a decision someone wrote down;
- ships small Node.js commands (no dependencies) that lint the code, check contrast, render the page in a real browser and run a gate;
- prints one honest line at the end: VERIFIED_FOR_REVIEW, UNVERIFIED_DRAFT or BLOCKED.

It supports Arabic and right-to-left layouts as a first-class case.

A mobile app is never marked verified from a web preview alone.

MIT license.
https://github.com/YoussTech-Gn/Provenia-Design
```

Read each community's current rules before posting.

## GitHub settings to check by hand

These cannot be set from a pull request. Check each one on the repository page while signed in with admin rights; the state below is not verified.

- [ ] **About description and topics** say everything Provenia makes, not only interfaces. Suggested description:

  ```text
  AI design skill for coding agents: websites, apps, UX, design systems, logos, brand identity, posters, social posts, email, print and videos. Original work, with a record of what was checked.
  ```

  Suggested topics to add: `logo-design`, `branding`, `graphic-design`, `motion-graphics`, `video`, `ui-ux`.
- [ ] **Release** for the current version exists, tagged on the `main` commit you intend to publish, with notes from that version's `CHANGELOG.md` section. The install commands in `docs/INSTALL.md` assume the tag exists.
- [ ] **Social preview** image (Settings → General → Social preview, 1280×640). Leave out other companies' logos, star counts, quotes, and screenshots of work the project did not produce.
- [ ] **Discussions** on, if the issue-template contact link should work.
- [ ] **Labels** `bug`, `enhancement`, `showcase` exist (the issue forms request them).
- [ ] **Private vulnerability reporting** on (`SECURITY.md` sends people there first).
