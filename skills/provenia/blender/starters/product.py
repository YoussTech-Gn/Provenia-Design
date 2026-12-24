# SPDX-License-Identifier: GPL-3.0-or-later
"""Starter: one object on a seamless ground, lit by a window and one lamp.
Rebuild the object, colours, light and camera for your subject. Delivering this scene as it is
delivers somebody else's idea."""
import kit

SIZE, FPS, FRAMES = (1080, 1920), 30, 90


def build():
    wall = kit.material("wall", "#C9B8A0", rough=0.9, grain=0.08, grain_scale=8)
    glaze = kit.material("glaze", "#27513F", rough=0.22, coat=0.6, vary=0.18, grain_scale=3)
    wood = kit.material("wood", "#8A5A34", rough=0.55, vary=0.3, grain_scale=5)
    kit.ground(wall, sweep=4)

    jar = kit.lathe("jar", [(0.01, 0), (0.62, 0), (0.86, 0.3), (0.94, 0.8), (0.80, 1.3), (0.56, 1.5), (0.56, 1.62), (0.50, 1.62), (0.50, 1.48)], glaze, uneven=0.006)
    lid = kit.lathe("lid", [(0.01, 0.34), (0.12, 0.34), (0.15, 0.25), (0.09, 0.14), (0.62, 0.12), (0.64, 0.04), (0.62, 0), (0.01, 0)], wood)
    # The lid drops, touches at frame 22, and the jar answers.
    kit.keys(lid, "location", {1: (0.25, 0, 3.4), 22: ((0, 0, 1.62), "in"), 27: ((0, 0, 1.70), "out"), 33: ((0, 0, 1.62), "in")})
    kit.keys(lid, "rotation_euler", {1: (0.5, 0.35, 0), 22: ((0.10, 0, 0.6), "linear"), 33: ((0, 0, 0.7), "out")})
    kit.keys(jar, "rotation_euler", {21: (0, 0, 0), 25: ((0.022, -0.012, 0), "out"), 40: ((0, 0, 0), "settle")})

    kit.sky("#9FB0C8", 0.35)
    kit.sun(elevation=26, azimuth=-62, strength=4.2, softness=1.2)
    kit.softbox((3.5, -3, 3.5), look=(0, 0, 0.8), size=2.2, power=160)
    cam, target = kit.camera((1.2, -5.2, 1.5), (0, 0, 1.3), lens=52, focus=(0, -0.7, 0.9), blur=0.35)
    kit.keys(cam, "location", {1: (1.2, -5.2, 1.5), 80: (-0.4, -7.0, 2.1)})
    kit.keys(target, "location", {1: (0, 0, 1.5), 80: (0, 0, 0.95)})
