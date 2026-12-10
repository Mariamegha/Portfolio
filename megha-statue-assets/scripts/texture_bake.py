"""Clean, decimate, UV and texture the generated statue mesh by projecting the reference photo.

Method (after kiln's photo projection / AssetFurnace Pixel Match): surfaces that face the
reference camera take the photo's real pixels; surfaces it cannot see take region colours
(hair / shirt / jeans / shoes / skin) sampled from the same photo.

blender -b --factory-startup --python texture_bake.py -- <shape.glb> <cutout.png> <out.blend> \
    [--faces 110000] [--tex 2048] [--fit fit.json]
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
shape, cutout, out_blend = (Path(a).resolve() for a in argv[:3])


def opt(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


TARGET_FACES = opt("--faces", 110000)
TEX = opt("--tex", 2048)
FIT = __import__("json").load(open(argv[argv.index("--fit") + 1])) if "--fit" in argv else None

# Silhouette measurements of the cut-out (px in a 1024 square), from sample_palette.
IMG_BBOX = dict(x0=378, x1=644, y0=54, y1=969)
PALETTE = {
    "hair": (0.055, 0.036, 0.038),
    "shirt": (0.208, 0.098, 0.145),
    "jeans": (0.47, 0.35, 0.55),
    "shoes": (0.05, 0.04, 0.045),
    "skin": (0.525, 0.31, 0.247),
}
# Heights as a fraction of figure height, measured on the reference.
Z_SHOE, Z_HEM, Z_NECK = 0.075, 0.622, 0.835

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(shape))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
obj.name = "MeghaStatue"
obj.data.name = "MeghaStatue"
# Bake transforms (glTF import adds a Y-up -> Z-up rotation on a parent/empty).
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o != obj:
        bpy.data.objects.remove(o, do_unlink=True)

# ── Clean ──
bm = bmesh.new()
bm.from_mesh(obj.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
# Drop tiny floating islands (generator debris).
islands, seen = [], set()
for v in bm.verts:
    if v.index in seen:
        continue
    stack, comp = [v], []
    seen.add(v.index)
    while stack:
        cur = stack.pop()
        comp.append(cur)
        for e in cur.link_edges:
            o = e.other_vert(cur)
            if o.index not in seen:
                seen.add(o.index)
                stack.append(o)
    islands.append(comp)
islands.sort(key=len, reverse=True)
removed = 0
for comp in islands[1:]:
    if len(comp) < 0.002 * len(bm.verts):
        bmesh.ops.delete(bm, geom=comp, context="VERTS")
        removed += len(comp)
bm.to_mesh(obj.data)
bm.free()
print(f"islands {len(islands)}, removed {removed} debris verts")

# Normalise: feet on z=0, centred on x/y, facing -Y (glTF +Z), height kept.
co = np.array([v.co[:] for v in obj.data.vertices])
lo, hi = co.min(0), co.max(0)
shift = Vector((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
obj.data.transform(__import__("mathutils").Matrix.Translation(shift))
co = np.array([v.co[:] for v in obj.data.vertices])
lo, hi = co.min(0), co.max(0)
H = hi[2] - lo[2]
print("height", round(H, 3), "width", round(hi[0] - lo[0], 3), "depth", round(hi[1] - lo[1], 3))

# ── Decimate ──
faces_before = len(obj.data.polygons)
mod = obj.modifiers.new("dec", "DECIMATE")
mod.ratio = min(1.0, TARGET_FACES / faces_before)
mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
print("faces", faces_before, "->", len(obj.data.polygons))

# ── Region colours (what the camera cannot see) ──
me = obj.data
attr = me.color_attributes.new("region", "FLOAT_COLOR", "POINT")
me.update()
normals = [v.normal for v in me.vertices]
xs = np.array([v.co.x for v in me.vertices])
hair_half_w = 0.37 * (hi[0] - lo[0])  # back hair curtain width
for i, v in enumerate(me.vertices):
    z = v.co.z / H
    back = normals[i].y > 0.15  # facing away from the reference camera
    if z < Z_SHOE:
        c = PALETTE["shoes"]
    elif z < Z_HEM:
        c = PALETTE["jeans"]
    elif z > Z_NECK:
        c = PALETTE["hair"] if (back or abs(v.co.x) > 0.06 * H or z > 0.95) else PALETTE["skin"]
    else:
        c = PALETTE["hair"] if back and abs(v.co.x) < hair_half_w else PALETTE["shirt"]
    attr.data[i].color = (*c, 1.0)

# ── What the reference camera sees: ray-cast visibility x smoothed-normal facing ──
from mathutils.bvhtree import BVHTree

nv = len(me.vertices)
nrm = np.array([v.normal[:] for v in me.vertices])
ed = np.array([e.vertices[:] for e in me.edges])
for _ in range(10):  # Laplacian smoothing of normals: ignores small hair-lock ridges
    acc = nrm.copy()
    cnt = np.ones(nv)
    np.add.at(acc, ed[:, 0], nrm[ed[:, 1]])
    np.add.at(acc, ed[:, 1], nrm[ed[:, 0]])
    np.add.at(cnt, ed[:, 0], 1)
    np.add.at(cnt, ed[:, 1], 1)
    nrm = acc / cnt[:, None]
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
facing_s = np.clip((-nrm[:, 1] - 0.0) / 0.3, 0, 1)
bvh = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
toward_cam = Vector((0, -1, 0))
vis = np.zeros(nv)
for i, v in enumerate(me.vertices):
    hit = bvh.ray_cast(v.co + toward_cam * 2e-3, toward_cam)
    vis[i] = 0.0 if hit[0] is not None else 1.0
# Soften the visibility edge one ring.
acc = vis.copy()
cnt = np.ones(nv)
np.add.at(acc, ed[:, 0], vis[ed[:, 1]])
np.add.at(acc, ed[:, 1], vis[ed[:, 0]])
np.add.at(cnt, ed[:, 0], 1)
np.add.at(cnt, ed[:, 1], 1)
vis = np.minimum(vis, acc / cnt * 1.4)
proj = me.attributes.new("proj", "FLOAT", "POINT")
proj.data.foreach_set("value", (vis * facing_s).astype(np.float32))
print("visible verts", int(vis.sum()), "of", nv)

# ── UVs ──
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.005, area_weight=0.6)
bpy.ops.object.mode_set(mode="OBJECT")

# ── Projection material, baked to a texture ──
img = bpy.data.images.load(str(cutout))
img.colorspace_settings.name = "sRGB"
W = img.size[0]
bx = IMG_BBOX
u0, u1 = bx["x0"] / W, bx["x1"] / W
v0, v1 = 1 - bx["y1"] / W, 1 - bx["y0"] / W
if FIT:
    sx, sz, bu, bv = FIT["sx"], FIT["sz"], FIT["bu"], FIT["bv"]
else:
    sx = sz = (v1 - v0) / H
    bu, bv = (u0 + u1) / 2, v0
print("projection", dict(sx=round(sx, 4), sz=round(sz, 4), bu=round(bu, 4), bv=round(bv, 4)))

mat = bpy.data.materials.new("Statue")
mat.use_nodes = True
nt = mat.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
N = nt.nodes.new
L = nt.links.new

tc = N("ShaderNodeTexCoord")
sep = N("ShaderNodeSeparateXYZ")
L(tc.outputs["Object"], sep.inputs[0])
mu = N("ShaderNodeMath")
mu.operation = "MULTIPLY_ADD"
mu.inputs[1].default_value = sx
mu.inputs[2].default_value = bu
L(sep.outputs["X"], mu.inputs[0])
mv = N("ShaderNodeMath")
mv.operation = "MULTIPLY_ADD"
mv.inputs[1].default_value = sz
mv.inputs[2].default_value = bv
L(sep.outputs["Z"], mv.inputs[0])
comb = N("ShaderNodeCombineXYZ")
L(mu.outputs[0], comb.inputs["X"])
L(mv.outputs[0], comb.inputs["Y"])
tex = N("ShaderNodeTexImage")
tex.image = img
tex.extension = "CLIP"
tex.interpolation = "Cubic"
L(comb.outputs[0], tex.inputs["Vector"])

pattr = N("ShaderNodeAttribute")
pattr.attribute_name = "proj"
facing = pattr.outputs["Fac"]
amask = N("ShaderNodeMapRange")
amask.inputs["From Min"].default_value = 0.6
amask.inputs["From Max"].default_value = 0.95
L(tex.outputs["Alpha"], amask.inputs["Value"])
fac = N("ShaderNodeMath")
fac.operation = "MULTIPLY"
L(facing, fac.inputs[0])
L(amask.outputs["Result"], fac.inputs[1])

region = N("ShaderNodeVertexColor")
region.layer_name = "region"
mix = N("ShaderNodeMix")
mix.data_type = "RGBA"
L(fac.outputs[0], mix.inputs["Factor"])
L(region.outputs["Color"], mix.inputs[6])
L(tex.outputs["Color"], mix.inputs[7])
emit = N("ShaderNodeEmission")
L(mix.outputs[2], emit.inputs["Color"])
outn = N("ShaderNodeOutputMaterial")
L(emit.outputs[0], outn.inputs["Surface"])

bake_img = bpy.data.images.new("MeghaStatue_albedo", TEX, TEX, alpha=False)
bake_img.colorspace_settings.name = "sRGB"
target = N("ShaderNodeTexImage")
target.image = bake_img
nt.nodes.active = target
obj.data.materials.clear()
obj.data.materials.append(mat)

sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 4
sc.render.bake.margin = 4
sc.render.bake.margin_type = "EXTEND"
bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
bpy.ops.object.bake(type="EMIT")
col = np.array(bake_img.pixels[:]).reshape(-1, 4)

# projection-factor bake (emission of fac)
L(fac.outputs[0], emit.inputs["Color"])
bpy.ops.object.bake(type="EMIT")
pf = np.array(bake_img.pixels[:]).reshape(-1, 4)[:, 0]
# ambient occlusion
sc.cycles.samples = 48
bpy.ops.object.bake(type="AO")
ao = np.array(bake_img.pixels[:]).reshape(-1, 4)[:, 0]
# Photo areas already carry their own shading: AO only lightly there, fully on the back.
k = 0.9 - 0.65 * pf
shade = 1 - k * (1 - ao)
col[:, :3] *= shade[:, None]
bake_img.pixels[:] = col.ravel()
albedo_path = out_blend.parent / "MeghaStatue_albedo.png"
bake_img.filepath_raw = str(albedo_path)
bake_img.file_format = "PNG"
bake_img.save()
bake_img.filepath = str(albedo_path)
print("baked", albedo_path)

# ── Final material: baked albedo, statue finish ──
for n in list(nt.nodes):
    nt.nodes.remove(n)
bsdf = N("ShaderNodeBsdfPrincipled")
bsdf.inputs["Roughness"].default_value = 0.48
bsdf.inputs["Metallic"].default_value = 0.12
bsdf.inputs["Coat Weight"].default_value = 0.25
alb = N("ShaderNodeTexImage")
alb.image = bake_img
L(alb.outputs["Color"], bsdf.inputs["Base Color"])
outn = N("ShaderNodeOutputMaterial")
L(bsdf.outputs[0], outn.inputs["Surface"])
me.color_attributes.remove(me.color_attributes["region"])
me.attributes.remove(me.attributes["proj"])

bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))
print("SAVED", out_blend)
