# Video, motion graphics and character loops

Read for video files and rendered loops. Surface `video`; evidence from `media-audit`. Interface motion stays with `references/motion.md` and Kinetia.

## Genre before script

Name the genre from what the viewer should do or feel, not from the format: a reel can carry any of these. If two fit, choose the one the promise needs.

| Genre | What carries it | Pace | Words on screen | Sound |
|---|---|---|---|---|
| Explainer, tech | A change the viewer can see | Beat, then a hold to read | Key words, not the whole narration | Voice, effects on actions |
| Motivation, essay | One thought, one voice, one turn | Follows the breath; the pause before the turn is a shot | The line itself may be the picture | Voice first, music under it, real silence |
| Product, food, commercial | The real thing, close: surface, use, result | Few shots, one hero action | Name, one claim, one action | The sound of the thing itself |
| Documentary, story | A person or place, and what changes | Shots last until they are understood | Names, places, dates | Real voices and the place |

Logo animation and loops have their own sections below. The rules under "Explainers" are for explainers only. Never pass generated or staged pictures off as real footage or as proof of a product.

**Direction checkpoint.** Before rendering, give the promise, the genre and the visual approach in three lines, then wait for a yes. Go on without waiting only when the user has told you to decide or nobody can answer, and say so.

## Script before pixels

Do not generate or render until this exists and the user has accepted any cost:

1. **Promise.** What the viewer gets, in one sentence.
2. **Shot table.** Time, picture, what changes, words on screen, words spoken, sound. The first two seconds show the subject itself, not a logo. A row whose "what changes" says only that text or a number changed is not a new shot.
3. **Voice.** Spoken sentences in the brand voice, read aloud and timed. Write French and English versions separately: French usually takes longer to say, so cut words, do not speed up the voice.
4. **Rights.** Source and licence of music, footage, fonts and voices.

Then name the default for the format (logo reveal, floating cards, words popping on every beat) and choose what this product can show that others cannot.

## Explainers: let the motion explain

An explainer is not an illustrated page with a moving background. Turn the picture off in your mind: if the captions alone tell the whole story, the motion is decoration.

- **Find the transformation.** Choose one or two simple shapes that can become each thing the story needs: object, control, measure, result. Each change of shape must say something true, such as "this turned into that". Write the chain down before drawing.
- **Change the whole frame when the state changes.** Give each part of the story its own composition, scale or ground colour. A short piece that keeps one layout from start to end feels like a single slide.
- **Show cause, then effect.** A visible action, the reaction it causes, then the result, each with its own beat.
- **Vary the rhythm.** Fast change, then a hold long enough to read, then change again. In the holds one element that matters may keep moving; a drifting background does not count.
- **Animate the hard frames.** Look at the middle of every change, not only at its start and end. The halfway picture should also be well drawn, with nothing fading over something unrelated.

Before sound, export a contact sheet with about two frames per second. Cover the words: the story should still be readable, and neighbouring rows should look different. If half of the sheet looks alike, return to the shot table.

## Direct

- One idea and one moving hero per shot. The eye needs one place to go.
- Prefer cuts between shots. Use a transition only when it explains a relation.
- Things arrive fast and settle softly; a change of position reads better than a fade alone. Avoid bounce unless the subject bounces.
- Hold text long enough to read it twice at normal speed.
- No empty frames. A short end card: name, one action, done.
- Keep lettering, logos and interface screens as real layers. Video models distort them.
- Plan one 9:16 master inside the `vertical` safe zone, then recompose for other formats. Do not just crop.

Build with what the project has. HTML-to-video tools such as HyperFrames (Apache-2.0) keep type and tokens exact; Remotion needs a paid licence for larger companies. Name the capability needed, not a vendor: video services open and close within months. Save every generated file locally the same day.

## Logo animation

For when the animated logo is the deliverable. An explainer still does not open with one.

1. **Start from the approved vector.** The last frame is that file, unchanged in shape, spacing and colour. Compare the two before delivery.
2. **Find the story in the drawing.** Ask what the things in the mark do in life, and what happens just before the picture that the logo shows. That event is the animation, and the logo is its last moment. It should belong to no other mark. A fade with a scale, a shine, a burst of particles, or parts that only slide into place fit every logo and say nothing.
3. **Give it a small world.** With about four seconds or more, start inside the scene: closer, larger or cropped, with the mark's own shapes acting as place, object and force. Let something happen to the main part, then let the world shrink or settle into the mark. Use only shapes and colours that the logo has, or that clearly grow out of them. Under three seconds keep one event and no scene.
4. **Cause and effect all the way to the name.** Each part moves because another part touched, carried, pushed or released it. The name is brought in by the same event, not by a separate effect afterwards.
5. **Finish the movement.** Give parts weight: a small preparation, a fast change, a soft arrival with one small reaction in what they touch. Loose parts lag behind what carries them. Parts that all share one curve look mechanical. Then step through the middle frame by frame: no jump, no tangle, no shape that changes size or line weight by accident, and nothing cut by the frame edge without intent.
6. **Fit the time given.** Leave the finished logo still for at least 0.8 s, and about a quarter of the piece at most (DESIGNED). Most of the rest belongs to the story. It must be readable to someone who looks up late.

Before sound, look at a contact sheet of five frames per second. If the first half could be described as "the parts of the logo arrive", return to step 2.

Deliver the version with sound, one without, a transparent one when it will sit on other pictures, and a still for reduced motion. Sound follows `references/sound.md`.

## Voice and sound

Decide the sound in the shot table, not at the end. Voice, effects, levels and rights are in `references/sound.md`; read it for any piece with sound. The piece must still work with no sound.

## Captions

Many people watch without sound, and some cannot hear it. Any video with speech needs captions in the spoken language; add the second language as a separate file.

| | English | French | Arabic |
|---|---|---|---|
| Reading speed | up to 20 characters per second | up to 17 | up to 20 |
| Line | 42 characters, two lines | same | same |
| On screen | 0.83 to 7 s | same | same |
| Marks | `Ready?` | `Prêt ?` with a non-breaking space | `جاهز؟` with no space |

Break lines by sense: never between an article and its noun or a first and last name. These are Netflix's published limits. Single words popping on the beat break them on purpose: then keep an ordinary caption file as well.

## Loops and characters

- Choose the format by need: Rive or dotLottie for states and interaction, WebM or animated WebP for rendered pictures with transparency, MP4 for ordinary video. GIF only where nothing else plays.
- Lock the camera and the point where the character stands in every state. Preload states so a change never flashes.
- WCAG 2.2.2: motion that starts by itself, sits beside other content and lasts over five seconds needs a way to pause or stop it. A two-second loop that repeats forever lasts over five seconds. Under reduced motion show a still.

## Check

```text
provenia media-audit reel.mp4 --preset vertical --captions reel.fr.srt --lang fr
provenia media-audit idle.webm --aspect 1:1 --alpha --loop
provenia media-audit ident.mp4 --aspect 1:1 --no-speech
```

Blocking: damaged file, wrong frame, a format that phones cannot play, a mostly black export, speech without captions, broken caption timing, captions with damaged accents, a visible loop seam. Leads: black opening, long holds, uneven frame rate, loudness far from −14 LUFS, true peak above −1 dBTP, voices that fade in mono, sound a phone cannot play, a drifting character, caption spacing, a long stretch without captions, captions that look like the other language, a short side under 720 px. Reading comfort is reported without blocking. `--no-speech` is a statement by you, and the report says so. Without FFmpeg every check is `SKIPPED`.

Then watch it once without sound, once without picture, and once on a phone. The tool judges none of that.

Several habits here (hero per frame, no empty frames, short end cards) agree with the published findings of motionmaxxing (Apache-2.0); the caption, loudness and black-frame checks follow the idea of ffmpeg-skill (MIT).
