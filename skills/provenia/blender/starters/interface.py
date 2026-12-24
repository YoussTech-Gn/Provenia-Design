# SPDX-License-Identifier: GPL-3.0-or-later
"""Starter: an interface as objects: panels at real depths and one control that is really pressed.
Use your product's own screen, words and colours. Small text belongs in an HTML layer on top."""
import kit

SIZE, FPS, FRAMES = (1080, 1920), 30, 84


def build():
    back = kit.material("back", "#DDE3DC", rough=0.7)
    glass = kit.material("glass", "#F4F8F5", rough=0.28, glass=0.85)
    solid = kit.material("solid", "#FBFCFA", rough=0.35, coat=0.3)
    ink = kit.material("ink", "#22302B", rough=0.5)
    accent = kit.material("accent", "#D9542B", rough=0.3, coat=0.5)
    off = kit.material("off", "#AEB9B2", rough=0.4)
    kit.ground(back, size=30)

    shape = kit.slab("shape", 2.6, 2.6, 0.5, radius=1.3, bevel=0.2, mat=accent)
    kit.keys(shape, "location", {1: (-1.9, 2.1, 0.6), 84: (-1.2, 1.7, 0.6)}, ease="linear")

    panel = kit.slab("panel", 3.4, 4.6, 0.14, radius=0.42, bevel=0.05, mat=glass)
    lines = [kit.slab(f"line{i}", w, 0.16, 0.03, radius=0.08, bevel=0.01, mat=ink) for i, w in enumerate((1.9, 1.3))]
    for i, o in enumerate(lines):
        o.location = (-0.35 - i * 0.3, 1.5 - i * 0.36, 0.10)
    track = kit.slab("track", 2.2, 1.1, 0.12, radius=0.55, bevel=0.05, mat=off)
    track.location = (0, -0.7, 0.13)
    knob = kit.lathe("knob", [(0.001, 0.26), (0.36, 0.26), (0.43, 0.2), (0.43, 0.06), (0.36, 0), (0.001, 0)], solid)
    # Press (frame 30), slide, release: the panel gives way under the press, then the track changes colour.
    kit.keys(knob, "location", {20: (-0.55, -0.7, 0.20), 30: ((-0.55, -0.7, 0.13), "out"), 42: ((0.55, -0.7, 0.13), "inout"), 52: ((0.55, -0.7, 0.20), "settle")})
    paint = kit.surface(off).inputs["Base Color"]
    kit.keys(paint, "default_value", {34: (*kit.rgb("#AEB9B2"), 1), 42: (*kit.rgb("#D9542B"), 1)})
    unit = kit.group("unit", panel, track, knob, *lines)
    kit.keys(unit, "location", {1: (0.4, -0.5, 2.2), 26: ((0, 0, 1.3), "out"), 30: ((0, 0, 1.22), "out"), 50: ((0, 0, 1.3), "settle")})
    kit.keys(unit, "rotation_euler", {1: (-0.5, 0.35, 0.12), 26: ((0, 0, 0), "out"), 30: ((0.03, -0.03, 0), "out"), 52: ((0, 0, 0), "settle")})

    kit.sky("#FFFFFF", 0.55)
    kit.sun(elevation=48, azimuth=-40, strength=2.6, colour="#FFF1DF", softness=6)
    kit.softbox((-3, 4, 6), look=(0, 0, 1), size=2.5, power=260)
    cam, target = kit.camera((1.6, -6.0, 9.5), (0, 0, 1.0), lens=50, focus=unit, blur=0.2)
    kit.keys(cam, "location", {1: (1.6, -6.0, 9.5), 60: (0, -2.2, 12.2)})
