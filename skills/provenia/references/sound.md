# Sound: video, sonic logos, interface sounds

Read when a piece has sound, or when someone asks for a sonic logo or interface sounds. Numbers marked DESIGNED are starting points chosen here, not a standard.

## Decide

Silence is the default. Write one line per sound: the event it reports, and what is lost without it. A sound with no answer goes. Repeated events get the quietest sounds or none; a loud or harsh sound is kept for something that needs action now.

## Sound for video

- Start with the voice, if there is one. The music drops while someone speaks, and no effect covers a word.
- Place effects on the moments that matter: the action, its reaction, the result. Put each on the frame where the change is visible. If that is not possible, slightly late is safer than early: people notice sound that comes about 45 ms early, but only about 125 ms late.
- At a change of scene, the sound of the next scene may begin just before its picture. Never do this with a hit.
- Use a few sounds that belong together: one key, one kind of material, one room.
- Change something when the story changes. A short silence before the result makes it larger.
- End on purpose, with the picture.
- The piece must still work with no sound.

A spoken line helps an explainer. When none is supplied, look for a voice before going silent: a local text-to-speech package, a voice in a package registry, or a service the user already has. Transcribe the result when you can: a word that is misheard needs new wording. Leave the voice out when the user wants that or when the search found nothing usable, and say which it was.

## Sonic logo

1. Write three ideas in words first, each from the brand's own material, gesture or place. Name the default (a rising chime, a deep hit) and leave it for a reason.
2. Sketch each as a plain melody or rhythm. If it cannot be hummed or tapped after two hearings, simplify it.
3. Keep it at 1.5 to 3 s (DESIGNED). Its last accent lands when the mark comes to rest.
4. Its identity must live above about 200 Hz, because phone speakers barely play what is below.
5. Deliver the full version, a short one, and the mark without sound.

No search for similar sound trademarks is made here; say so.

## Interface sounds

- Off by default on the web, or with a switch that is easy to find.
- Never the only signal: the same event is visible and reaches assistive technology.
- Sound that starts by itself and lasts more than 3 seconds needs a way to pause it, stop it or change its volume (WCAG 1.4.2, level A).
- `prefers-reduced-motion` is about motion and says nothing about sound.
- In a native app use the platform's category for interface sounds, so that silent mode and volume are respected, and check it on a phone.
- One family: the same source, key and ending. Success and error differ in shape, not only in pitch. Taps under about 100 ms, confirmations under about 400 ms (DESIGNED). Start and end each file with a very short fade, so that it does not click.
- To synthesise them in code, ui-sound-design-skill (MIT) is one option.

## Levels

| Where | Aim | Basis |
|---|---|---|
| Web and social video | near −14 LUFS | Common practice; the platforms publish no official target |
| Any delivered file | true peak under −1 dBTP | EBU R 128 |
| Broadcast that follows EBU R 128 | −23 LUFS | EBU R 128; ask the broadcaster for its own sheet |
| Interface sounds | matched to each other by ear | No standard |

`provenia media-audit` measures loudness, true peak, what is lost when both channels play from one speaker, and what is lost below 200 Hz. All are leads. For a sound file without a picture run `provenia media-audit tap.wav --audio` and list it in `config.deliverables` with surface `audio`. A file that does not decode or is silent blocks; an abrupt start or end is a lead. It gives no loudness target, because the file is mixed later. Under 400 ms only the loudest moment is reported: use it to compare the sounds of one family.

## Rights and listening

- Record the source and licence of every sample, track and voice. A synthetic voice is labelled as synthetic, and a native listener is asked to check it.
- Listen on a phone speaker, on headphones and once at low volume. If you cannot hear, the handoff says that nobody has listened yet and asks the user to do it before publishing.
