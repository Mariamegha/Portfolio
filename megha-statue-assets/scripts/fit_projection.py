"""Fit the front projection (image -> mesh) by maximising silhouette IoU.

Mesh frame = the one texture_bake.py uses: X centred on the bbox, Z from the feet (glTF y),
looking from glTF +Z. Prints the affine params: u = sx*X + bu, v = sz*Z + bv (image uv, v up).

python fit_projection.py <shape.glb> <cutout.png> [--json out.json]
"""
import json
import sys

import numpy as np
import trimesh
from PIL import Image, ImageDraw

shape, cutout = sys.argv[1], sys.argv[2]
mesh = trimesh.load(shape, force="mesh")
v = mesh.vertices
X = v[:, 0] - (v[:, 0].min() + v[:, 0].max()) / 2
Z = v[:, 1] - v[:, 1].min()
H = Z.max()

# Rasterise the mesh silhouette at 1 px = 2 mm.
PX = 500
W = int(np.ceil((X.max() - X.min()) * PX)) + 40
Hh = int(np.ceil(H * PX)) + 40
ox, oz = -X.min() * PX + 20, 20
mask = Image.new("L", (W, Hh), 0)
d = ImageDraw.Draw(mask)
px = np.stack([X * PX + ox, Hh - (Z * PX + oz)], 1)
for f in mesh.faces:
    d.polygon([tuple(px[i]) for i in f], fill=255)
M = np.array(mask) > 127

alpha = Image.open(cutout).split()[-1]
S = alpha.size[0]


def iou(sx, sz, bu, bv):
    # For each mesh-grid pixel, the image pixel it maps to.
    # grid pixel (i,j) -> X = (j - ox)/PX, Z = (Hh - i - oz)/PX -> u,v -> image px
    a = sx / PX * S
    c = sz / PX * S
    coeffs = (
        a, 0, (-ox / PX * sx + bu) * S,
        0, c, (1 - ((Hh - oz) / PX * sz + bv)) * S,
    )
    warped = alpha.transform((W, Hh), Image.AFFINE, coeffs, resample=Image.BILINEAR)
    A = np.array(warped) > 127
    inter = (A & M).sum()
    return inter / max(1, (A | M).sum())


# Initial guess from bboxes.
ys, xs = np.where(np.array(alpha) > 127)
s0 = (ys.max() - ys.min()) / S / H
best = (s0, s0, (xs.min() + xs.max()) / 2 / S, 1 - ys.max() / S)
best_iou = iou(*best)
print("start", [round(b, 4) for b in best], round(best_iou, 4))
for step in (0.03, 0.012, 0.005, 0.002, 0.0008):
    improved = True
    while improved:
        improved = False
        for k in range(4):
            for sgn in (-1, 1):
                cand = list(best)
                cand[k] += sgn * step * (best[k] if k < 2 else 1)
                sc = iou(*cand)
                if sc > best_iou + 1e-5:
                    best, best_iou, improved = tuple(cand), sc, True
print("fit", [round(b, 5) for b in best], "IoU", round(best_iou, 4))
if "--json" in sys.argv:
    json.dump(dict(sx=best[0], sz=best[1], bu=best[2], bv=best[3], iou=best_iou, H=float(H)), open(sys.argv[sys.argv.index("--json") + 1], "w"))
