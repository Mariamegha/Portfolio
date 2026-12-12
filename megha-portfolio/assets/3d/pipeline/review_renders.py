"""Turntable review renders: front, 3/4, side, back (+ face close-up) into one contact sheet.

blender -b --factory-startup --python review_renders.py -- <model.glb> <out_dir> [--material] [--face]
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
model, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
use_material = "--material" in argv
out.mkdir(parents=True, exist_ok=True)

if model.suffix == ".blend":
    bpy.ops.wm.open_mainfile(filepath=str(model))
    for o in list(bpy.context.scene.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o, do_unlink=True)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(model))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]

# Bounds of everything imported.
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
centre = (lo + hi) / 2
height = hi.z - lo.z

scene = bpy.context.scene
scene.render.engine = "BLENDER_WORKBENCH"
shading = scene.display.shading
shading.light = "FLAT" if use_material else "STUDIO"
shading.color_type = ("VERTEX" if "--vcol" in argv else "TEXTURE") if use_material else "SINGLE"
shading.single_color = (0.78, 0.76, 0.74)
shading.show_cavity = not use_material
shading.cavity_type = "BOTH"
shading.show_shadows = False
scene.render.resolution_x = 640
scene.render.resolution_y = 960
scene.render.film_transparent = False
scene.world = bpy.data.worlds.new("w")
scene.view_settings.view_transform = "Standard"

cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

views = {"front": 0, "three_quarter": 40, "side": 90, "back": 180}
files = []
for name, az in views.items():
    a = math.radians(az)
    # glTF +Z (front) becomes Blender -Y.
    d = Vector((math.sin(a), -math.cos(a), 0))
    cam.location = centre + d * height * 3
    cam.rotation_euler = (math.radians(90), 0, a)
    cam_data.ortho_scale = height * 1.08
    f = out / f"{name}.png"
    scene.render.filepath = str(f)
    bpy.ops.render.render(write_still=True)
    files.append(f)

if "--face" in argv:
    head_c = Vector((centre.x, centre.y, hi.z - height * 0.075))
    for name, az in (("face_front", 0), ("face_34", 35)):
        a = math.radians(az)
        cam.location = head_c + Vector((math.sin(a), -math.cos(a), 0)) * height
        cam.rotation_euler = (math.radians(90), 0, a)
        cam_data.ortho_scale = height * 0.2
        scene.render.resolution_x = scene.render.resolution_y = 640
        f = out / f"{name}.png"
        scene.render.filepath = str(f)
        bpy.ops.render.render(write_still=True)

print("RENDERED", [str(f) for f in files], "height", round(height, 3))
