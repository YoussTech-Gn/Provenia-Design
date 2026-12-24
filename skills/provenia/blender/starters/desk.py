# SPDX-License-Identifier: GPL-3.0-or-later
"""Starter: flat things with weight, seen from above: paper, a mounted picture, a strip, a disc.
Give each sheet your own artwork with kit.material(image='file.png'). Rebuild the arrangement."""
import kit

SIZE, FPS, FRAMES = (1080, 1920), 30, 90


def build():
    table = kit.material("table", "#3B4A45", rough=0.85, grain=0.2, grain_scale=14, vary=0.12)
    paper = kit.material("paper", "#E9E1CF", rough=0.95, grain=0.12, grain_scale=60, vary=0.04)
    print_ = kit.material("print", "#A9482C", rough=0.8, vary=0.2, grain_scale=2)
    strip = kit.material("strip", "#E3B23C", rough=0.9, grain=0.1, grain_scale=50)
    metal = kit.material("metal", "#C9CCD0", rough=0.28, metal=1, grain=0.05, grain_scale=60)
    kit.ground(table)

    page = kit.sheet("page", 3.6, 4.8, paper, curl=0.6, flat=0.8)
    page.location, page.rotation_euler = (0, 0, 0.01), (0, 0, 0.05)
    curl = page.data.shape_keys.key_blocks["curl"]

    mount = kit.slab("mount", 2.3, 2.9, 0.06, radius=0.03, bevel=0.01, mat=paper)
    art = kit.sheet("art", 2.0, 2.5, print_)
    art.location.z = 0.035
    card = kit.group("card", mount, art)
    # The card lands on the page at frame 20; the page corner answers.
    kit.keys(card, "location", {1: (1.2, 1.6, 2.6), 20: ((0.1, 0.25, 0.05), "in"), 24: ((0.1, 0.25, 0.09), "out"), 28: ((0.1, 0.25, 0.05), "in")})
    kit.keys(card, "rotation_euler", {1: (0.35, -0.25, 0.5), 20: ((0, 0, -0.05), "out")})
    kit.keys(curl, "value", {1: 0.35, 20: (0.35, "linear"), 23: (0.9, "out"), 44: (0.3, "settle")})

    band = kit.sheet("band", 2.6, 0.5, strip, curl=0.4, corner=(1, 0), flat=0.5)
    kit.keys(band, "location", {30: (-4.5, -1.5, 0.12), 48: ((-0.2, -1.5, 0.10), "out")})
    band.rotation_euler = (0, 0, 0.04)
    kit.keys(band.data.shape_keys.key_blocks["curl"], "value", {30: 1.0, 46: (1.0, "linear"), 58: (0.08, "settle")})

    disc = kit.slab("disc", 0.6, 0.6, 0.08, radius=0.3, bevel=0.015, mat=metal)
    kit.throw(disc, (3, -3.6, 0.4), (1.15, -1.85, 0.06), 44, 60, height=1.0, turns=1)

    kit.sky("#A8B4C4", 0.45)
    kit.sun(elevation=32, azimuth=-60, strength=4.5, softness=2.0)
    kit.softbox((2, 3, 6), size=3, power=140)
    cam, target = kit.camera((0.9, -4.2, 5.2), (0.1, 0.2, 0), lens=50, focus=(0.1, 0, 0), blur=0.25)
    kit.keys(cam, "location", {1: (0.9, -4.2, 5.2), 75: (0, -1.8, 13.0)})
    kit.keys(target, "location", {1: (0.1, 0.4, 0), 75: (0, -0.15, 0)})
