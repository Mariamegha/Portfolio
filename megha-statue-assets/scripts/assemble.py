"""Assemble the UV'd OBJ + painted albedo into a textured .blend and GLB (run in Blender).

blender -b --factory-startup --python assemble.py -- mesh_uv.obj albedo.png out.blend out.glb
"""
import sys
from pathlib import Path

import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
obj_path, albedo, out_blend, out_glb = (str(Path(a).resolve()) for a in argv[:4])

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=obj_path, forward_axis="NEGATIVE_Z", up_axis="Y")
obj = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
obj.name = obj.data.name = "MeghaStatue"
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
# normalise: feet on the floor, centred, 2 m tall (matches the painter's normalisation)
zs = [v.co.z for v in obj.data.vertices]
k = 2.0 / (max(zs) - min(zs))
obj.scale = (k, k, k)
bpy.ops.object.transform_apply(scale=True)
zmin = min(v.co.z for v in obj.data.vertices)
for v in obj.data.vertices:
    v.co.z -= zmin
bpy.ops.object.shade_smooth()

img = bpy.data.images.load(albedo)
img.colorspace_settings.name = "sRGB"
mat = bpy.data.materials.new("Statue")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
tex = nt.nodes.new("ShaderNodeTexImage")
tex.image = img
nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.8
normal_png = albedo.replace(".png", "_normal.png")
import os
if os.path.exists(normal_png):
    nimg = bpy.data.images.load(normal_png)
    nimg.colorspace_settings.name = "Non-Color"
    ntex = nt.nodes.new("ShaderNodeTexImage")
    ntex.image = nimg
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = 1.0
    nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
obj.data.materials.clear()
obj.data.materials.append(mat)

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=out_blend, compress=True)
bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_image_format="JPEG")
print("SAVED", out_blend, out_glb, len(obj.data.polygons), "faces")
