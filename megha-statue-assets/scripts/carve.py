"""Build a statue from several turntable views: silhouette carving (visual hull) + multi-view paint.

No AI generation and no GPU. Each view is a background-removed RGBA image of the full figure
(feet at the bottom, head at the top) taken from a known turntable angle:

    phi = 0 front, 90 her left side, 180 back, 270 her right side (45/135/225/315 diagonals)

The figure is assumed upright and the views roughly orthographic and the same size, so each
view is normalised by the figure's height and centred on the legs.

python carve.py out.ply front.png:0 left.png:90 back.png:180 right.png:270 [--res 0.006] [--dilate 4]
"""
import sys

import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage
from skimage import measure

args, skip = [], False
for a in sys.argv[1:]:
    if skip:
        skip = False
    elif a.startswith("--"):
        skip = True
    else:
        args.append(a)
out = args[0]
views_arg = args[1:]


def opt(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


H = 2.0  # figure height in metres after normalisation
RES = opt("--res", 0.006)
DILATE = opt("--dilate", 4)
HALF = opt("--half", 0.42)


def cam(phi):
    p = np.radians(phi)
    pos = np.array([np.sin(p), -np.cos(p), 0.0])  # direction from figure to camera
    right = np.array([np.cos(p), np.sin(p), 0.0])  # screen-right in that view
    return pos, right


views = []
for va in views_arg:
    path, phi = va.rsplit(":", 1)
    im = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32) / 255
    a = im[..., 3] > 0.5
    a = ndimage.binary_opening(a, iterations=2)
    lab, n = ndimage.label(a)
    if n > 1:  # keep the largest blob
        a = lab == (np.argmax(ndimage.sum(a, lab, range(1, n + 1))) + 1)
    rows = np.where(a.any(1))[0]
    top, bot = rows[0], rows[-1]
    s = H / (bot - top)  # metres per pixel
    legs = a.copy()
    zrow = (bot - np.arange(a.shape[0])) * s
    legs[(zrow < 0.12 * H) | (zrow > 0.42 * H)] = False
    cx = np.where(legs)[1].mean()
    pos, right = cam(float(phi))
    views.append(dict(path=path, phi=float(phi), rgb=im[..., :3], mask=a, carve=ndimage.binary_dilation(a, iterations=DILATE),
                      paint=ndimage.binary_erosion(a, iterations=3), s=s, bot=bot, cx=cx, pos=pos, right=right))
    print(f"view {phi:>5}: {path}  height {bot - top}px  centre x {cx:.1f}")

# ── Visual hull on a voxel grid ──
xs = np.arange(-HALF, HALF, RES)
zs = np.arange(-0.01, H + 0.02, RES)
X, Y = np.meshgrid(xs, xs, indexing="ij")
occ = np.ones((len(xs), len(xs), len(zs)), bool)
for v in views:
    u = X * v["right"][0] + Y * v["right"][1]  # metres, screen-right
    col = np.round(v["cx"] + u / v["s"]).astype(int)
    row = np.round(v["bot"] - zs / v["s"]).astype(int)
    hgt, wid = v["carve"].shape
    okc = (col >= 0) & (col < wid)
    okr = (row >= 0) & (row < hgt)
    m = np.zeros((len(xs), len(xs), len(zs)), bool)
    sub = v["carve"][np.clip(row, 0, hgt - 1)][:, np.clip(col, 0, wid - 1)]  # (nz, nx, ny)
    m[:] = np.moveaxis(sub, 0, -1)
    m &= okc[..., None] & okr[None, None, :]
    occ &= m
# Floor shadows survive the carve as thin fins by the feet. Below the shins, clear voxels that
# reach sideways beyond the leg extent measured at knee height.
kz = np.argmin(np.abs(zs - 0.28 * H))
lowz = zs < 0.14 * H
for axis, margin in ((0, 0.05), (1, 0.12)):  # x: left/right, y: front/back (shoes point forward)
    prof = occ[:, :, kz].any(axis=1 - axis)
    idx = np.where(prof)[0]
    if len(idx):
        lo, hi = xs[idx[0]] - margin, xs[idx[-1]] + margin
        bad = (xs < lo) | (xs > hi)
        if axis == 0:
            occ[bad][:, :, lowz] = False
            occ[np.ix_(bad, np.ones(len(xs), bool), lowz)] = False
        else:
            occ[np.ix_(np.ones(len(xs), bool), bad, lowz)] = False
print("voxels kept", int(occ.sum()))

field = ndimage.gaussian_filter(occ.astype(np.float32), 1.2)
verts, faces, _, _ = measure.marching_cubes(field, 0.5, spacing=(RES, RES, RES))
verts += np.array([xs[0], xs[0], zs[0]])
mesh = trimesh.Trimesh(verts, faces[:, ::-1], process=True)
mesh = max(mesh.split(only_watertight=False), key=lambda m: len(m.faces))
trimesh.smoothing.filter_taubin(mesh, lamb=0.5, nu=-0.53, iterations=12)
print("mesh", len(mesh.vertices), "verts", len(mesh.faces), "faces")

# ── Paint: blend every view by how squarely it sees each vertex, with occlusion ──
V = mesh.vertices
N = mesh.vertex_normals
acc = np.zeros((len(V), 3))
wsum = np.zeros(len(V))
for v in views:
    u = V @ v["right"]
    d = V @ v["pos"]  # larger = nearer that camera
    col = v["cx"] + u / v["s"]
    row = v["bot"] - V[:, 2] / v["s"]
    hgt, wid = v["mask"].shape
    ci = np.clip(np.round(col).astype(int), 0, wid - 1)
    ri = np.clip(np.round(row).astype(int), 0, hgt - 1)
    # depth buffer at half resolution: nearest surface per pixel
    zb = np.full((hgt // 2 + 1, wid // 2 + 1), -np.inf)
    np.maximum.at(zb, (ri // 2, ci // 2), d)
    zb = ndimage.maximum_filter(zb, size=3)
    visible = d >= zb[ri // 2, ci // 2] - 0.025
    facing = np.clip(N @ v["pos"], 0, 1)
    w = facing ** opt("--sharp", 16.0) * visible * v["paint"][ri, ci]
    acc += w[:, None] * v["rgb"][ri, ci]
    wsum += w
miss = wsum < 1e-4
print("unpainted verts", int(miss.sum()))
color = acc / np.maximum(wsum, 1e-6)[:, None]
if miss.any():  # fill gaps from the nearest painted vertex
    tree = __import__("scipy.spatial", fromlist=["cKDTree"]).cKDTree(V[~miss])
    _, idx = tree.query(V[miss])
    color[miss] = color[~miss][idx]
mesh.visual.vertex_colors = np.hstack([np.clip(color, 0, 1) * 255, np.full((len(V), 1), 255)]).astype(np.uint8)
mesh.export(out)
yup = mesh.copy()  # glTF is Y-up: (x, y, z) -> (x, z, -y)
yup.apply_transform(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], float))
yup.export(out.rsplit(".", 1)[0] + ".glb")
print("saved", out, "height", round(float(V[:, 2].max() - V[:, 2].min()), 3))
