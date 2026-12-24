# Picture first: hero frame, 3D scenes, movement review

Read together with `video.md` or `graphic.md`, before anything is drawn. Those files decide what the piece says; this one decides how it is made.

## 1. One finished picture before any movement

Make the hero frame first: the single moment that would work as the poster of the piece, at final quality, with its real light, colour, lettering and crop. Movement cannot rescue a picture that would not stop anyone by itself.

- Make three that differ in viewpoint, light and arrangement, not in colour alone. Look at each at full size and at phone size. Redraw the one that looks like a template.
- Show the three and wait for the user's choice. If the user told you to decide, choose, and say which and why.
- A picture the user supplies, or one from an image model that they agreed to pay for, may set the direction. Rebuild it; never deliver it as your own scene, and never copy another maker's composition.

## 2. Flat or built?

| Build a 3D scene | Stay flat |
|---|---|
| The subject has a body: product, food container, tool, coin, paper, building, control | The subject is a person's face, a gesture, a crowd: drawn figures or real footage |
| Weight, material, light or depth carries the idea | The idea is a word, a chart, a symbol, a rhythm |
| The logo is an object that could exist | The approved style of the brand is flat |

Mixing is normal: one to three built shots inside a film, with flat lettering above. Do not build everything because the tool is there.

Without Blender, `scene` answers `no-blender`: use three.js in a page that is stepped frame by frame, or stay flat, and say which. Never start a paid render or generative video without a yes.

## 3. Build

```text
provenia scene new product --to film/jar.py     (or desk, interface)
provenia scene still film/jar.py --at 1,45,90   (the pictures; look at them)
provenia scene draft film/jar.py                (small moving version and a sheet)
provenia scene final film/jar.py                (full size; stops and continues safely)
```

A starter shows how the kit works. Replace its objects, colours, light, camera and timing; a delivered starter is a template. `blender/kit.py` in this skill has short notes on every call:

- Surfaces: `material(name, colour, rough, metal, grain, vary, glass, glow, coat, image)`. Real things are uneven: give large plain surfaces some `grain` or `vary`.
- Shapes: `slab` (card, key, phone), `lathe` (anything turned), `sheet` (paper with a lifting corner), `text`, `svg` (the approved logo), `mesh`, `ground`, `group`. All of `bpy` is there for the rest.
- Light: one main light with a direction, then `sky` low enough to keep shadows. `softbox` also draws the reflections in metal and glass, so place it for those.
- `look("true")` keeps brand colours near their hex values. `look("film")` shifts them.
- Movement: `keys`, `each`, `throw`. Lens: `camera(..., blur=)` on one subject only.

Small text, captions and joined scripts such as Arabic go into a flat layer above the picture (`--alpha` renders a scene without background). Large lettering may be part of the scene.

## 4. Movement with weight

Write the events with frame numbers before you animate: what touches what, on which frame, and what answers. Then:

- Contact is exact. A thing lands on a frame, and something else shows it: a rebound, a bend, a neighbour that shifts, a shadow that closes.
- Heavy things move late and stop once. Light things overshoot. No two parts share the same curve and start.
- The camera makes one movement per shot, with a reason: reveal, follow or arrive. It settles after the action, not with it.
- Begin inside the action and end on the hero frame, held long enough to read.

## 5. Look, correct, look again

Read the sheet that `draft` writes. For any other film: `provenia scene sheet film.mp4`. Its red frames are the fastest moments, where faults hide. Check that nothing passes through anything, floats, is cut by the edge without intent, changes size, or goes dark; that the subject is the clearest thing in each frame; and that shadows stay with their objects. Correct at least once, then ask of the whole sheet: which frame is the weakest, and why is it there?

Do two rounds before the final render. Then add sound (`sound.md`) and run `media-audit` or `render --target graphic` on the finished file: `scene` gives no evidence to the gate.

## Cost and rights

On a processor a full-size frame can take a minute or more; a graphics card is much faster. `still` and `draft` print a guess. If it is too long, shorten the built shots first, then use `--side 540 --samples 16`, which enlarges the result; say so in the handoff. `--minutes 8` stops in time, and the same command continues.

What you render is the user's. Scripts that call Blender's API are GPL when published; the ones here are in `blender/` with their own licence.
