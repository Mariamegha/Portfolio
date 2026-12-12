"""Add a humanoid spine skeleton, smooth weights and a looping Idle (breathing + sway), then export.

The figure's hands are clasped against the body, so arm/finger bones would only tear the
mesh: the skeleton is the axial chain (root, hips, spine, chest, neck, head), which carries
every motion the statue needs. Weights are smooth along height, so nothing creases.

blender -b --factory-startup --python rig_export.py -- <textured.blend> <out.glb> <source.blend>
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :]
src, out_glb, out_blend = (Path(a).resolve() for a in argv[:3])
bpy.ops.wm.open_mainfile(filepath=str(src))
obj = bpy.data.objects["MeghaStatue"]
H = max(v.co.z for v in obj.data.vertices)

# Bone chain: (name, head z, tail z) as fractions of height.
CHAIN = [
    ("Root", 0.0, 0.42),
    ("Hips", 0.42, 0.56),
    ("Spine", 0.56, 0.66),
    ("Chest", 0.66, 0.79),
    ("Neck", 0.79, 0.86),
    ("Head", 0.86, 1.0),
]
arm_data = bpy.data.armatures.new("MeghaRig")
rig = bpy.data.objects.new("MeghaRig", arm_data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
prev = None
for name, z0, z1 in CHAIN:
    b = arm_data.edit_bones.new(name)
    b.head = (0, 0.02 * H if name in ("Neck", "Head") else 0, z0 * H)
    b.tail = (0, 0.02 * H if name == "Head" else 0, z1 * H)
    b.roll = 0
    if prev:
        b.parent = prev
        b.use_connect = abs(prev.tail.z - b.head.z) < 1e-6 and prev.tail.y == b.head.y
    prev = b
bpy.ops.object.mode_set(mode="OBJECT")

# Smooth weights: linear blend between neighbouring bone centres along Z.
centres = np.array([(z0 + z1) / 2 for _, z0, z1 in CHAIN]) * H
centres[0] = 0.30 * H  # legs follow Root fully up to here
groups = [obj.vertex_groups.new(name=n) for n, _, _ in CHAIN]
for v in obj.data.vertices:
    z = v.co.z
    if z <= centres[0]:
        groups[0].add([v.index], 1.0, "REPLACE")
        continue
    if z >= centres[-1]:
        groups[-1].add([v.index], 1.0, "REPLACE")
        continue
    k = int(np.searchsorted(centres, z)) - 1
    t = (z - centres[k]) / (centres[k + 1] - centres[k])
    t = t * t * (3 - 2 * t)  # smoothstep: softer transitions
    groups[k].add([v.index], 1 - t, "REPLACE")
    groups[k + 1].add([v.index], t, "REPLACE")
obj.parent = rig
mod = obj.modifiers.new("Armature", "ARMATURE")
mod.object = rig

# ── Idle: 8 s loop @ 30 fps. Two breaths, one slow sway, a gentle look-around. ──
FPS, SECONDS = 30, 8
N = FPS * SECONDS
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 0, N
rig.animation_data_create()
action = bpy.data.actions.new("Idle")
rig.animation_data.action = action
pb = rig.pose.bones
for b in pb:
    b.rotation_mode = "XYZ"
for f in range(0, N + 1, 3):
    t = f / N * 2 * math.pi
    breath = 0.5 - 0.5 * math.cos(2 * t)  # 2 breaths per loop
    # Bone axes: Y along the bone (world up), X = world X, Z = world -Y (towards the front).
    pb["Chest"].scale = (1 + 0.016 * breath, 1 + 0.004 * breath, 1 + 0.022 * breath)
    pb["Chest"].keyframe_insert("scale", frame=f)
    pb["Spine"].rotation_euler = (math.radians(-0.8 * breath), math.radians(1.6 * math.sin(t)), math.radians(0.7 * math.sin(t)))
    pb["Spine"].keyframe_insert("rotation_euler", frame=f)
    pb["Hips"].rotation_euler = (0, 0, math.radians(0.6 * math.sin(t + 0.6)))
    pb["Hips"].keyframe_insert("rotation_euler", frame=f)
    pb["Neck"].rotation_euler = (math.radians(1.2 * breath), math.radians(2.0 * math.sin(t + 1.2)), 0)
    pb["Neck"].keyframe_insert("rotation_euler", frame=f)
    pb["Head"].rotation_euler = (math.radians(-2.0 + 1.5 * math.sin(t + 2.0)), math.radians(4.5 * math.sin(t + 0.4)), math.radians(1.2 * math.sin(t + 2.5)))
    pb["Head"].keyframe_insert("rotation_euler", frame=f)
sc.frame_set(0)

# Deformation check: max vertex displacement across the loop.
dg = bpy.context.evaluated_depsgraph_get()
base = np.array([v.co[:] for v in obj.evaluated_get(dg).to_mesh().vertices])
worst = 0.0
for f in (N // 8, N // 4, N // 2, 3 * N // 4):
    sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    cur = np.array([v.co[:] for v in obj.evaluated_get(dg).to_mesh().vertices])
    worst = max(worst, float(np.linalg.norm(cur - base, axis=1).max()))
sc.frame_set(0)
print(f"max idle displacement {worst * 1000:.1f} mm on a {H:.2f} m figure")

# Rest pose for the exported scene.
for b in pb:
    b.rotation_euler = (0, 0, 0)
    b.scale = (1, 1, 1)

bpy.ops.file.pack_all()
out_blend.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)
print("SAVED", out_blend)

bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
rig.select_set(True)
out_glb.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(out_glb),
    export_format="GLB",
    use_selection=True,
    export_image_format="JPEG",
    export_jpeg_quality=90,
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_skins=True,
    export_yup=True,
    export_apply=False,
)
print("EXPORTED", out_glb)
