# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (c) 2026 YoussTech
"""Started by `provenia scene`. Renders frames of a scene script and reports one JSON line per frame.

The scene script sets SIZE = (width, height), FRAMES and optionally FPS, and defines build().
"""
import json
import os
import runpy
import sys
import time
import warnings

warnings.filterwarnings("ignore", category=DeprecationWarning)
import bpy  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True  # leave no files in the skill folder
sys.path.insert(0, HERE)


def say(**kw):
    print("PROVENIA " + json.dumps(kw), flush=True)


def device(wanted):
    """Use a graphics card when Cycles finds one, else the processor."""
    if wanted == "cpu":
        return "CPU"
    prefs = bpy.context.preferences.addons.get("cycles")
    if prefs:
        for kind in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
            try:
                prefs.preferences.compute_device_type = kind
                prefs.preferences.get_devices()
            except (TypeError, RuntimeError):
                continue
            cards = [d for d in prefs.preferences.devices if d.type == kind]
            if cards:
                for d in prefs.preferences.devices:
                    d.use = d.type == kind
                bpy.context.scene.cycles.device = "GPU"
                return kind
    return "CPU"


def main():
    job = json.loads(sys.argv[sys.argv.index("--") + 1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    import kit
    kit.look("true")
    script = os.path.abspath(job["script"])
    os.chdir(os.path.dirname(script))
    sys.path.insert(1, os.path.dirname(script))
    space = runpy.run_path(script)
    width, height = space["SIZE"]
    last, fps = int(space["FRAMES"]), int(space.get("FPS", 30))
    if job["mode"] == "info":
        say(size=[width, height], frames=last, fps=fps, blender=bpy.app.version_string)
        return
    space["build"]()
    if not scene.camera:
        raise SystemExit("the scene has no camera: call kit.camera() in build()")
    used = device(job["device"])
    r = scene.render
    r.fps, scene.frame_start, scene.frame_end = fps, 1, last
    r.resolution_x, r.resolution_y, r.resolution_percentage = job["width"], job["height"], 100
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA" if job["alpha"] else "RGB"
    r.film_transparent, r.use_persistent_data = job["alpha"], True
    r.use_motion_blur, r.motion_blur_shutter = True, float(space.get("SHUTTER", 0.5))
    c = scene.cycles
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = job["samples"], True, 0.03
    c.max_bounces, c.transmission_bounces, c.caustics_reflective, c.caustics_refractive = 8, 8, False, False
    c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
    say(device=used, blender=bpy.app.version_string)
    started = time.time()
    for f in job["frames"]:
        t = time.time()
        scene.frame_set(f)
        part = os.path.join(job["out"], f"{f:04d}.part.png")
        r.filepath = part
        bpy.ops.render.render(write_still=True)
        os.replace(part, os.path.join(job["out"], f"{f:04d}.png"))
        say(frame=f, seconds=round(time.time() - t, 2))
        if job["maxSeconds"] and time.time() - started > job["maxSeconds"]:
            say(stopped=f)
            break
    if job.get("blend"):
        bpy.ops.wm.save_as_mainfile(filepath=job["blend"], check_existing=False)


main()
