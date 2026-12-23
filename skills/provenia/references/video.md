# Video, motion graphics and character loops

Read for video files and rendered loops. Surface `video`; evidence from `media-audit`. Interface motion stays with `references/motion.md` and Kinetia.

## Script before pixels

Do not generate or render until this exists and the user has accepted any cost:

1. **Promise.** What the viewer gets, in one sentence.
2. **Shot table.** Time, picture, words on screen, words spoken, sound. The first two seconds show the subject itself, not a logo.
3. **Voice.** Spoken sentences in the brand voice, read aloud and timed. Write French and English versions separately: French usually takes longer to say, so cut words, do not speed up the voice.
4. **Rights.** Source and licence of music, footage, fonts and voices.

Then name the default for the format (logo reveal, floating cards, words popping on every beat) and choose what this product can show that others cannot.

## Direct

- One idea and one moving hero per shot. The eye needs one place to go.
- Prefer cuts between shots. Use a transition only when it explains a relation.
- Things arrive fast and settle softly; a change of position reads better than a fade alone. Avoid bounce unless the subject bounces.
- Hold text long enough to read it twice at normal speed.
- No empty frames. A short end card: name, one action, done.
- Keep lettering, logos and interface screens as real layers. Video models distort them.
- Plan one 9:16 master inside the `vertical` safe zone, then recompose for other formats. Do not just crop.

Build with what the project has. HTML-to-video tools such as HyperFrames (Apache-2.0) keep type and tokens exact; Remotion needs a paid licence for larger companies. Name the capability needed, not a vendor: video services open and close within months. Save every generated file locally the same day.

## Captions

Many people watch without sound, and some cannot hear it. Any video with speech needs captions in the spoken language; add the second language as a separate file.

| | English | French |
|---|---|---|
| Reading speed | up to 20 characters per second | up to 17 |
| Line | 42 characters, two lines | same |
| On screen | 0.83 to 7 s | same |
| Marks | `Ready?` | `Prêt ?` with a non-breaking space |

Break lines by sense: never between an article and its noun or a first and last name. These are Netflix's published limits. Single words popping on the beat break them on purpose: then keep an ordinary caption file as well.

## Loops and characters

- Choose the format by need: Rive or dotLottie for states and interaction, WebM or animated WebP for rendered pictures with transparency, MP4 for ordinary video. GIF only where nothing else plays.
- Lock the camera and the point where the character stands in every state. Preload states so a change never flashes.
- WCAG 2.2.2: motion that starts by itself, sits beside other content and lasts over five seconds needs a way to pause or stop it. A two-second loop that repeats forever lasts over five seconds. Under reduced motion show a still.

## Check

```text
provenia media-audit reel.mp4 --preset vertical --captions reel.fr.srt --lang fr
provenia media-audit idle.webm --aspect 1:1 --alpha --loop
```

Blocking: damaged file, wrong frame, a format that phones cannot play, a mostly black export, speech without captions, broken caption timing, captions with damaged accents, a visible loop seam. Leads: black opening, long holds, uneven frame rate, loudness far from −14 LUFS, a drifting character, caption spacing, a long stretch without captions, captions that look like the other language, a short side under 720 px. Reading comfort is reported without blocking. `--no-speech` is a statement by you, and the report says so. Without FFmpeg every check is `SKIPPED`.

Then watch it once without sound, once without picture, and once on a phone. The tool judges none of that.

Several habits here (hero per frame, no empty frames, short end cards) agree with the published findings of motionmaxxing (Apache-2.0); the caption, loudness and black-frame checks follow the idea of ffmpeg-skill (MIT).
