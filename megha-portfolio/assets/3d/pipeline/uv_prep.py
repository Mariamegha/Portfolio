"""Decimate the carved mesh and UV-unwrap it, giving the head extra texture space (run in Blender).

blender -b --factory-startup --python uv_prep.py -- in.glb out.glb [--faces 80000] [--head-scale 4]
"""
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
src, dst = argv[0], argv[1]


def opt(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


FACES = opt("--faces", 80000)
HEAD_SCALE = opt("--head-scale", 4.0)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obj = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
obj.name = "MeghaStatue"
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

me = obj.data
for a in list(me.color_attributes):
    me.color_attributes.remove(a)
ratio = min(1.0, FACES / len(me.polygons))
mod = obj.modifiers.new("dec", "DECIMATE")
mod.ratio = ratio
bpy.ops.object.modifier_apply(modifier="dec")
bpy.ops.object.shade_smooth()

zmax = max(v.co.z for v in me.vertices)
bpy.ops.object.mode_set(mode="EDIT")
bm = bmesh.from_edit_mesh(me)
head_idx = {f.index for f in bm.faces if f.calc_center_median().z > zmax * 0.86}


def select(idx):
    for f in bm.faces:
        f.select = f.index in idx
    bmesh.update_edit_mesh(me)


# unwrap head and body separately so their UV islands never mix
select(head_idx)
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004, scale_to_bounds=False)
select({f.index for f in bm.faces} - head_idx)
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004, scale_to_bounds=False)
bm = bmesh.from_edit_mesh(me)
uv = bm.loops.layers.uv.active
bm.faces.ensure_lookup_table()
# equalise density across all islands first: rescale the head set relative to the body by world area
import math


def uv_area(faces):
    t = 0.0
    for f in faces:
        pts = [l[uv].uv for l in f.loops]
        for i in range(1, len(pts) - 1):
            t += abs((pts[i] - pts[0]).cross(pts[i + 1] - pts[0])) / 2
    return t


head = [bm.faces[i] for i in head_idx]
body = [f for f in bm.faces if f.index not in head_idx]
dens_h = uv_area(head) / sum(f.calc_area() for f in head)
dens_b = uv_area(body) / sum(f.calc_area() for f in body)
k = math.sqrt(dens_b / dens_h * HEAD_SCALE)
for f in head:
    for l in f.loops:
        l[uv].uv *= k
bmesh.update_edit_mesh(me)
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, margin=0.004)
bpy.ops.object.mode_set(mode="OBJECT")
head = head_idx
print("faces", len(me.polygons), "head faces", len(head))
bpy.ops.wm.obj_export(filepath=dst, export_selected_objects=True, export_materials=False, export_uv=True, export_normals=True, forward_axis="NEGATIVE_Z", up_axis="Y")
print("EXPORTED", dst)
