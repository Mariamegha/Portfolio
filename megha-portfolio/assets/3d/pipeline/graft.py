"""Graft one model's head onto another model's body, each keeping its own texture (run in Blender).

blender -b --factory-startup --python graft.py -- body.obj body_albedo.png head.obj head_albedo.png out.blend [--cut 0.845]

Both meshes are normalised to a 2 m figure standing on z = 0. Body faces above the cut and head
faces below it are removed (with a small overlap so no gap opens), and the head is shifted so its
neck ring sits on the body's neck ring. Each part's *_normal.png is used when present.
"""
import os
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :]
body_obj, body_tex, head_obj, head_tex, out_blend = (str(Path(a).resolve()) for a in argv[:5])
CUT = float(argv[argv.index("--cut") + 1]) if "--cut" in argv else 0.845
H = 2.0

bpy.ops.wm.read_factory_settings(use_empty=True)


def load(path, name, tex):
    before = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=path, forward_axis="NEGATIVE_Z", up_axis="Y")
    obj = (set(bpy.data.objects) - before).pop()
    obj.name = name
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = obj.data
    co = np.array([v.co[:] for v in me.vertices])
    co[:, 2] -= co[:, 2].min()
    co *= H / co[:, 2].max()
    for v, c in zip(me.vertices, co):
        v.co = c
    me.uv_layers.active.name = "UVMap"
    mat = bpy.data.materials.new(name + "_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.8
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(tex)
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    npng = tex.replace(".png", "_normal.png")
    if os.path.exists(npng):
        ni = bpy.data.images.load(npng)
        ni.colorspace_settings.name = "Non-Color"
        nn = nt.nodes.new("ShaderNodeTexImage")
        nn.image = ni
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(nn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    me.materials.clear()
    me.materials.append(mat)
    return obj


def trim(obj, keep):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()


def ring(obj, z, tol=0.012):
    pts = np.array([v.co[:] for v in obj.data.vertices if abs(v.co.z - z) < tol])
    return pts[:, :2].mean(0), np.ptp(pts[:, 0])


body = load(body_obj, "Body", body_tex)
head = load(head_obj, "Head", head_tex)
zc = CUT * H
cb, wb = ring(body, zc)
ch, wh = ring(head, zc)
print(f"neck ring body centre {cb.round(3)} width {wb:.3f} | head centre {ch.round(3)} width {wh:.3f}")
R = float(argv[argv.index("--neck-r") + 1]) if "--neck-r" in argv else 0.14
d = cb - ch
rad_b = lambda c: float(np.hypot(c.x - cb[0], c.y - cb[1]))
rad_h = lambda c: float(np.hypot(c.x - ch[0], c.y - ch[1]))
# body: drop only the neck/head column above the cut, so the shoulders stay whole
trim(body, lambda c: c.z < zc + 0.01 or (rad_b(c) > R and c.z < 0.88 * H))
# head: keep the head, plus the part of the neck/hair inside the column
trim(head, lambda c: c.z > zc - 0.03 and (rad_h(c) < R + 0.02 or c.z > 0.88 * H))
for v in head.data.vertices:
    v.co.x += d[0]
    v.co.y += d[1]

bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
head.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
obj.name = obj.data.name = "MeghaStatue"
bpy.ops.object.shade_smooth()
print("faces", len(obj.data.polygons), "materials", len(obj.data.materials))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=out_blend, compress=True)
print("SAVED", out_blend)
