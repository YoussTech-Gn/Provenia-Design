# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (c) 2026 YoussTech
"""Helpers for Provenia scene scripts: units are metres-like, Z is up, frames start at 1.

Every movement is written as one key per frame, so what you compute is what renders.
"""
import math
import os
import random

import bpy
from mathutils import Vector

random.seed(7)
FPS = 30


# ---------------------------------------------------------------- colour and materials
def rgb(colour):
    """'#B5471F' or (r, g, b) in sRGB 0-1 -> linear, as Blender expects."""
    if isinstance(colour, str):
        h = colour.lstrip("#")
        if len(h) != 6:
            raise ValueError(f"colour must look like #B5471F, got {colour}")
        colour = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in colour)


def material(name, colour="#888888", rough=0.5, metal=0.0, grain=0.0, grain_scale=30.0, vary=0.0,
             glass=0.0, glow=0.0, coat=0.0, image=None):
    """One physically based surface.

    grain: height of fine relief (0.1 paper, 0.3 clay); vary: 0-1, uneven colour;
    glass: 0-1, light passes through; glow: light given off; image: picture file as colour.
    """
    m = bpy.data.materials.new(name)
    tree = m.node_tree or _tree(m)
    b = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    base = (*rgb(colour), 1)
    b.inputs["Base Color"].default_value = base
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Transmission Weight"].default_value = glass
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Emission Color"].default_value = base
    b.inputs["Emission Strength"].default_value = glow
    if image:
        t = tree.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.abspath(image), check_existing=True)
        tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
        if glow:
            tree.links.new(t.outputs["Color"], b.inputs["Emission Color"])
        if t.image.channels == 4:
            tree.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    if grain or vary:
        at = tree.nodes.new("ShaderNodeTexCoord")
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = grain_scale
        noise.inputs["Detail"].default_value = 6
        tree.links.new(at.outputs["Object"], noise.inputs["Vector"])
        if grain:
            bump = tree.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = min(1, grain)
            bump.inputs["Distance"].default_value = 0.02
            tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
            tree.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        if vary and not image:
            ramp = tree.nodes.new("ShaderNodeValToRGB")
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.35, 0.7
            for stop, k in zip(ramp.color_ramp.elements, (1 - vary, 1 + vary)):
                stop.color = (*[min(1, c * k) for c in base[:3]], 1)
            tree.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
            tree.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    m.diffuse_color = base
    return m


def _tree(m):
    m.use_nodes = True
    return m.node_tree


def surface(m):
    """The main node of a material, to animate its values: keys(surface(m).inputs['Emission Strength'], ...)."""
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


# ---------------------------------------------------------------- shapes
def _add(name, data, mat=None):
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    if mat:
        data.materials.append(mat)
    return o


def mesh(name, verts, faces, mat=None, smooth=True):
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    d.validate()
    d.update()
    for p in d.polygons:
        p.use_smooth = smooth
    return _add(name, d, mat)


def _outline(w, h, r, steps=10):
    r = min(r, w / 2, h / 2)
    pts = []
    for cx, cy, start in ((w / 2 - r, h / 2 - r, 0), (r - w / 2, h / 2 - r, 90), (r - w / 2, r - h / 2, 180), (w / 2 - r, r - h / 2, 270)):
        for k in range(steps + 1):
            a = math.radians(start + 90 * k / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def _curve(name, outlines, depth, bevel, mat):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = max(0, depth / 2 - bevel), bevel, 5
    for pts in outlines:
        s = c.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, (x, y) in zip(s.points, pts):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    return _add(name, c, mat)


def slab(name, w, h, depth, radius=0.1, bevel=0.02, mat=None):
    """A plate with rounded corners and soft edges: card, key, phone, tile. Centred, facing up."""
    bevel = min(bevel, depth / 2)
    return _curve(name, [_outline(w - 2 * bevel, h - 2 * bevel, max(radius - bevel, 0.001))], depth, bevel, mat)


def lathe(name, profile, mat=None, segments=128, uneven=0.0):
    """Turn a list of (radius, height) points around Z: bowl, cup, bottle, coin, knob."""
    pts = _smooth(profile)
    phase = random.random() * 6
    verts, faces = [], []
    for r, z in pts:
        for s in range(segments):
            a = s / segments * math.tau
            k = max(r, 0.0005) * (1 + uneven * math.sin(2 * a + phase))
            verts.append((k * math.cos(a), k * math.sin(a), z))
    for i in range(len(pts) - 1):
        for s in range(segments):
            n = (s + 1) % segments
            faces.append((i * segments + s, i * segments + n, (i + 1) * segments + n, (i + 1) * segments + s))
    return mesh(name, verts, faces, mat)


def _smooth(p, n=6):
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for k in range(n):
            u = k / n
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u
                                    + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3) for j in (0, 1)))
    return out + [tuple(p[-1])]


def sheet(name, w, h, mat=None, curl=0.0, corner=(1, 1), flat=0.55):
    """Thin paper lying flat, with its picture mapped to the whole sheet.

    Shape key 'curl' lifts `corner` (or an edge, such as (1, 0)) by up to `curl` metres. The first
    `flat` part of the way from the opposite side stays down, so things can lie on it.
    keys(paper.data.shape_keys.key_blocks['curl'], 'value', {1: 1, 20: 0.1}).
    """
    n = 48
    verts = [((i / n - 0.5) * w, (j / n - 0.5) * h, 0) for j in range(n + 1) for i in range(n + 1)]
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    o = mesh(name, verts, faces, mat)
    uv = o.data.uv_layers.new(name="UVMap")
    for loop in o.data.loops:
        x, y, _ = verts[loop.vertex_index]
        uv.data[loop.index].uv = (x / w + 0.5, y / h + 0.5)
    if curl:
        o.shape_key_add(name="Basis")
        k = o.shape_key_add(name="curl")
        reach = sum(abs(c) for c in corner)
        for i, (x, y, z) in enumerate(verts):
            u = max(0, ((x / w * corner[0] + y / h * corner[1]) / reach + 0.5 - flat) / (1 - flat))
            k.data[i].co = (x - corner[0] * u * u * curl * 0.35, y - corner[1] * u * u * curl * 0.35, z + curl * u * u)
        k.value = 0
    return o


def text(name, words, font=None, size=1.0, depth=0.0, bevel=0.0, mat=None, align="CENTER", spacing=1.0):
    """Real lettering from a .ttf or .otf file. Latin only: joined scripts such as Arabic need shaping,
    which Blender does not do; set those in HTML over the picture."""
    c = bpy.data.curves.new(name, "FONT")
    c.body = words
    if font:
        c.font = bpy.data.fonts.load(os.path.abspath(font), check_existing=True)
    c.size, c.extrude, c.bevel_depth = size, max(0, depth / 2 - bevel), bevel
    c.offset = -bevel  # a bevel grows the outline; this keeps the letters at their drawn weight
    c.align_x, c.align_y, c.space_character = align, "CENTER", spacing
    return _add(name, c, mat)


def svg(path, depth=0.05, bevel=0.0, width=1.0, mat=None):
    """Bring in an approved logo as solid shapes. Returns an empty that moves all of them.

    Without `mat` the file's own colours stay. Text must already be outlines."""
    before = set(bpy.data.objects)
    try:
        bpy.ops.preferences.addon_enable(module="io_curve_svg")
    except Exception:
        pass
    bpy.ops.import_curve.svg(filepath=os.path.abspath(path))
    parts = [o for o in bpy.data.objects if o not in before]
    if not parts:
        raise ValueError(f"no shapes found in {path}")
    bpy.context.view_layer.update()
    corners = [o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
    lo = [min(c[k] for c in corners) for k in range(3)]
    hi = [max(c[k] for c in corners) for k in range(3)]
    scale = width / (hi[0] - lo[0])
    root = group("logo")
    for i, o in enumerate(parts):
        o.parent = root
        o.scale = tuple(s * scale for s in o.scale)
        o.location = [(o.location[k] - (lo[k] + hi[k]) / 2) * scale for k in range(2)] + [i * 0.0005]
        k = o.scale[0] or 1
        o.data.extrude, o.data.bevel_depth = max(0, depth / 2 - bevel) / k, bevel / k
        o.data.offset = -bevel / k
        if mat:
            o.data.materials.clear()
            o.data.materials.append(mat)
    return root


def group(name, *children):
    """An invisible parent: move it and everything in it follows."""
    o = _add(name, None)
    for c in children:
        c.parent = o
    return o


def ground(mat, size=60, sweep=None):
    """A floor. `sweep` = distance behind the origin where it curves up into a seamless wall."""
    if sweep is None:
        return mesh("ground", [(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [(0, 1, 2, 3)], mat, smooth=False)
    r, line = 3.0, [(-size, 0.0)]
    line += [(sweep + r * math.sin(a), r - r * math.cos(a)) for a in (math.pi / 2 * k / 24 for k in range(25))]
    line.append((sweep + r, size))
    verts = [(x, y, z) for y, z in line for x in (-size, size)]
    return mesh("ground", verts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(line) - 1)], mat)


# ---------------------------------------------------------------- light and camera
def sky(colour="#8FA3C0", strength=0.4):
    """Light from everywhere. Low values keep shadows deep."""
    w = bpy.context.scene.world or bpy.data.worlds.new("world")
    bpy.context.scene.world = w
    tree = w.node_tree or _tree(w)
    bg = next(n for n in tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (*rgb(colour), 1), strength
    return w


def sun(elevation=35, azimuth=-50, strength=4.0, colour="#FFE2BC", softness=1.5):
    """Hard daylight. elevation 10-30 = long shadows; azimuth 0 = from behind the camera, 90 = from the right."""
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.color, d.angle = strength, rgb(colour), math.radians(softness)
    o = _add("sun", d)
    e, a = math.radians(elevation), math.radians(azimuth)
    o.rotation_euler = (-Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))).to_track_quat("-Z", "Y").to_euler()
    return o


def softbox(at, look=(0, 0, 0), size=3.0, power=300, colour="#FFFFFF"):
    """A large lamp. It also draws the bright shapes seen in metal and glass, so place it for those."""
    d = bpy.data.lights.new("softbox", "AREA")
    d.energy, d.size, d.color = power, size, rgb(colour)
    o = _add("softbox", d)
    o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o


def camera(at, look, lens=50, focus=None, blur=0.0):
    """Returns (camera, target). Move either with keys(). blur: 0 = all sharp, 1 = strong, on `focus` (object or point)."""
    d = bpy.data.cameras.new("camera")
    d.lens, d.clip_end = lens, 500
    o, target = _add("camera", d), _add("camera target", None)
    o.location, target.location = at, look
    c = o.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"
    if blur:
        d.dof.use_dof = True
        d.dof.aperture_fstop = 1.2 / blur
        if hasattr(focus, "location"):
            d.dof.focus_object = focus
        else:
            f = _add("focus", None)
            f.location = focus or look
            d.dof.focus_object = f
    bpy.context.scene.camera = o
    return o, target


# ---------------------------------------------------------------- movement
def _settle(u):
    """Arrives fast, passes its place by about 4 percent, returns."""
    return 1 - math.exp(-6.2 * u) * math.cos(6.0 * u) if u < 1 else 1.0


EASE = {
    "linear": lambda u: u,
    "in": lambda u: u ** 3,
    "out": lambda u: 1 - (1 - u) ** 4,
    "inout": lambda u: u * u * u * (u * (6 * u - 15) + 10),
    "settle": _settle,
    "hold": lambda u: 0.0 if u < 1 else 1.0,
}


def between(keys_, f, ease="inout"):
    """Value at frame f from {frame: value} or {frame: (value, ease used to arrive there)}."""
    ks = sorted(keys_)
    val = lambda k: keys_[k][0] if isinstance(keys_[k], tuple) and len(keys_[k]) == 2 and isinstance(keys_[k][1], str) else keys_[k]
    how = lambda k: keys_[k][1] if isinstance(keys_[k], tuple) and len(keys_[k]) == 2 and isinstance(keys_[k][1], str) else ease
    if f <= ks[0]:
        return val(ks[0])
    for a, b in zip(ks, ks[1:]):
        if f <= b:
            u = EASE[how(b)]((f - a) / (b - a))
            x, y = val(a), val(b)
            return x + (y - x) * u if isinstance(x, (int, float)) else tuple(p + (q - p) * u for p, q in zip(x, y))
    return val(ks[-1])


def keys(target, path, keys_, ease="inout"):
    """Animate anything that has a value: keys(obj, 'location', {1: (0,0,3), 20: ((0,0,0), 'settle')})."""
    each(target, path, lambda f: between(keys_, f, ease), min(keys_), max(keys_))


def each(target, path, fn, first, last):
    """Animate with your own function of the frame number, for arcs, waves and contacts."""
    for f in range(int(first), int(last) + 1):
        setattr(target, path, fn(f))
        target.keyframe_insert(data_path=path, frame=f)


def throw(obj, start, end, first, last, height=1.0, turns=1.0):
    """An arc from start to end with a spin, a small rebound and a rest. The object lands on frame `last`."""
    a, b = Vector(start), Vector(end)
    way = math.atan2(b.y - a.y, b.x - a.x)
    obj.rotation_mode = "AXIS_ANGLE"

    def place(f):
        if f <= last:
            u = max(0, (f - first) / (last - first))
            p = a.lerp(b, u)
            p.z += 4 * height * u * (1 - u)
            return p
        k = f - last
        return b + Vector((0, 0, 0.08 * height * math.exp(-k * 0.4) * abs(math.sin(k * 1.2))))

    def spin(f):
        u = min(1, max(0, (f - first) / (last - first)))
        t = math.tau * turns * EASE["inout"](u) + (0.1 * math.exp(-(f - last) * 0.4) * math.sin((f - last) * 1.6) if f > last else 0)
        return (t, -math.sin(way), math.cos(way), 0)

    each(obj, "location", place, first, last + 14)
    each(obj, "rotation_axis_angle", spin, first, last + 14)


def look(style="true"):
    """'true' keeps brand colours close to their hex values; 'film' rolls highlights off like film and shifts them."""
    v = bpy.context.scene.view_settings
    v.view_transform = {"true": "Khronos PBR Neutral", "film": "AgX", "plain": "Standard"}[style]
