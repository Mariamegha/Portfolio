"""Paint a UV texture from several turntable views (same view convention as carve.py).

Every texel's 3D position and normal is rasterised from the UV layout, then coloured from the
view that sees it most squarely (sharp weighting, depth-tested, edge pixels trimmed).

python paint_tex.py mesh_uv.glb albedo.png front.png:0 left.png:90 ... [--tex 2048] [--sharp 24]
"""
import sys

import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage

args, skip = [], False
for a in sys.argv[1:]:
    if skip:
        skip = False
    elif a.startswith("--"):
        skip = True
    else:
        args.append(a)
src, out = args[0], args[1]
views_arg = args[2:]


def opt(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


TEX = opt("--tex", 2048)
SHARP = opt("--sharp", 24.0)
TRIM = opt("--trim", 9)
MIN_FACING = opt("--min-facing", 0.4)
H = 2.0

scene = trimesh.load(src, process=False)  # keep UV seam splits
mesh = scene.to_geometry() if isinstance(scene, trimesh.Scene) else scene
V = mesh.vertices @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # glTF Y-up -> Z-up
V[:, 2] -= V[:, 2].min()
V *= H / V[:, 2].max()  # same normalisation as the views
F = mesh.faces
UV = mesh.visual.uv
tm = trimesh.Trimesh(V, F, process=False)
VN = tm.vertex_normals

# ── rasterise texel positions and normals ──
import os
cache = f"{src}.{TEX}.raster.npz"
pos = np.zeros((TEX, TEX, 3), np.float32)
nrm = np.zeros((TEX, TEX, 3), np.float32)
cov = np.zeros((TEX, TEX), bool)
P = UV[F] * (TEX - 1)
if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(src):
    z = np.load(cache)
    pos, nrm, cov = z["pos"], z["nrm"], z["cov"]
    F_iter = []
else:
    F_iter = range(len(F))  # (nf, 3, 2) pixel coords, v up
P[..., 1] = (TEX - 1) - P[..., 1]
for fi in F_iter:
    t = P[fi]
    x0, y0 = np.floor(t.min(0)).astype(int)
    x1, y1 = np.ceil(t.max(0)).astype(int)
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
    q = np.stack([xs.ravel() + 0.5, ys.ravel() + 0.5], -1)
    a, b, c = t
    den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-12:
        continue
    l1 = ((b[1] - c[1]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[1])) / den
    l2 = ((c[1] - a[1]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[1])) / den
    l3 = 1 - l1 - l2
    inside = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
    if not inside.any():
        continue
    L = np.stack([l1, l2, l3], -1)[inside]
    px = np.clip(q[inside, 0].astype(int), 0, TEX - 1)
    py = np.clip(q[inside, 1].astype(int), 0, TEX - 1)
    f = F[fi]
    pos[py, px] = L @ V[f]
    nrm[py, px] = L @ VN[f]
    cov[py, px] = True
nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-9
if F_iter:
    np.savez_compressed(cache, pos=pos, nrm=nrm, cov=cov)
print("texels covered", int(cov.sum()), f"({cov.mean() * 100:.1f}%)")

Pt = pos[cov]
Nt = nrm[cov]


def cam(phi):
    p = np.radians(phi)
    return np.array([np.sin(p), -np.cos(p), 0.0]), np.array([np.cos(p), np.sin(p), 0.0])


# --base tex.png: keep an existing texture (same UV layout) on the front, paint only what it lacks
BASE = sys.argv[sys.argv.index("--base") + 1] if "--base" in sys.argv else None
if BASE:
    _b = np.asarray(Image.open(BASE).convert("RGB").resize((TEX, TEX))).astype(np.float32) / 255
    base_c = _b[cov]
    nf = Nt @ np.array([0.0, -1.0, 0.0])
    bw = np.clip((nf + 0.2) / 0.3, 0, 1)
    bw = bw * bw * (3 - 2 * bw)
    zmin = opt("--base-zmin", 0.0) * H  # keep the base only above this height (e.g. the face)
    if zmin > 0:
        bz = np.clip((Pt[:, 2] - (zmin - 0.04 * H)) / (0.04 * H), 0, 1)
        bw = bw * bz * bz * (3 - 2 * bz)
    front_owned = bw >= 0.999
    print("base keeps", int(front_owned.sum()), "texels fully")
acc = np.zeros((len(Pt), 3))
wsum = np.zeros(len(Pt))
best = np.zeros(len(Pt))
for va in views_arg:
    path, phi = va.rsplit(":", 1)
    im = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32) / 255
    a = im[..., 3] > 0.5
    lab, n = ndimage.label(a)
    if n > 1:
        a = lab == (np.argmax(ndimage.sum(a, lab, range(1, n + 1))) + 1)
    rows = np.where(a.any(1))[0]
    top, bot = rows[0], rows[-1]
    s = H / (bot - top)
    legs = a.copy()
    zrow = (bot - np.arange(a.shape[0])) * s
    legs[(zrow < 0.12 * H) | (zrow > 0.42 * H)] = False
    cx = np.where(legs)[1].mean()
    paint = ndimage.binary_erosion(a, iterations=TRIM)
    cpos, right = cam(float(phi))
    hgt, wid = a.shape
    # refine alignment: shift/scale this view so the mesh's own silhouette best matches it,
    # separately for the body and the head (perspective shifts heads in diagonal views)
    def fit(sel, zlo, zhi):
        best_v, best_p = -1, (0.0, 1.0)
        pu = (V[sel] @ right)
        pz = V[sel, 2]
        band = (zrow >= zlo) & (zrow <= zhi)
        tgt = a & band[:, None]
        for sc in (0.97, 0.985, 1.0, 1.015, 1.03):
            for dx in range(-60, 61, 2):
                cc = np.round(cx + dx + pu / (s * sc)).astype(int)
                rr = np.round(bot - pz / s).astype(int)
                ok = (cc >= 0) & (cc < wid) & (rr >= 0) & (rr < hgt)
                m = np.zeros_like(a)
                m[rr[ok], cc[ok]] = True
                m = ndimage.binary_dilation(m, iterations=2) & band[:, None]
                iou = (m & tgt).sum() / max((m | tgt).sum(), 1)
                if iou > best_v:
                    best_v, best_p = iou, (dx, sc)
        return best_p, best_v

    zhead = 0.84 * H
    (dxb, scb), ib = fit(V[:, 2] < zhead, 0.0, zhead)
    (dxh, sch), ih = fit(V[:, 2] >= zhead - 0.05, zhead - 0.05, H)
    print(f"  align {phi}: body dx {dxb:+d} s {scb} (IoU {ib:.3f})  head dx {dxh:+d} s {sch} (IoU {ih:.3f})")
    t = np.clip((Pt[:, 2] - (zhead - 0.06)) / 0.06, 0, 1)  # blend body->head alignment at the neck
    dx_t = dxb * (1 - t) + dxh * t
    sc_t = scb * (1 - t) + sch * t
    col = cx + dx_t + (Pt @ right) / (s * sc_t)
    row = bot - Pt[:, 2] / s
    d = Pt @ cpos
    ci = np.clip(np.round(col).astype(int), 0, wid - 1)
    ri = np.clip(np.round(row).astype(int), 0, hgt - 1)
    zb = np.full((hgt, wid), -np.inf)
    np.maximum.at(zb, (ri, ci), d)
    zb = ndimage.maximum_filter(zb, size=3)
    visible = d >= zb[ri, ci] - 0.02
    facing = np.clip(Nt @ cpos, 0, 1)
    if BASE and "--splat" in sys.argv and float(phi) % 360 == 0:
        sp = np.zeros((hgt, wid, 3), np.float32)
        vis = visible & (facing > 0.05)
        sp[ri[vis], ci[vis]] = base_c[vis]
        Image.fromarray((np.clip(sp, 0, 1) * 255).astype(np.uint8)).save(sys.argv[sys.argv.index("--splat") + 1])
        print("splat saved")
        sys.exit(0)
    w = facing**SHARP * visible * paint[ri, ci] * (facing >= MIN_FACING)
    # the face comes from the straight-on front view only: no ghost faces from the diagonals
    face_zone = (Pt[:, 2] > 0.84 * H) & (Nt @ np.array([0.0, -1.0, 0.0]) > 0.3)
    # clasped hands sit in front of the hips: the hull fills the gap, so diagonals paint ghost hands
    face_zone |= (Pt[:, 2] > 0.34 * H) & (Pt[:, 2] < 0.56 * H) & (Nt @ np.array([0.0, -1.0, 0.0]) > 0.45)
    # neck, shirt and legs: the front view owns everything it can see well; diagonals only wrap round
    if float(phi) % 360 == 0:
        front_owned = face_zone | ((w > 0) & (facing > 0.55))
    else:
        assert "front_owned" in globals(), "pass the front view (:0) first"
        w = np.where(front_owned, 0.0, w)
    # bilinear colour sample
    x = np.clip(col, 0, wid - 1.001)
    y = np.clip(row, 0, hgt - 1.001)
    x0, y0 = x.astype(int), y.astype(int)
    fx, fy = (x - x0)[:, None], (y - y0)[:, None]
    rgb = im[..., :3]
    c = (rgb[y0, x0] * (1 - fx) * (1 - fy) + rgb[y0, x0 + 1] * fx * (1 - fy)
         + rgb[y0 + 1, x0] * (1 - fx) * fy + rgb[y0 + 1, x0 + 1] * fx * fy)
    acc += w[:, None] * c
    wsum += w
    print(f"view {phi:>5} {path}: best for {int((w > best).sum())} texels")
    best = np.maximum(best, w)

col = acc / np.maximum(wsum, 1e-9)[:, None]
miss = wsum < 1e-6
if BASE:
    # match the painted views' colours to the base texture across the overlap band, dark and light separately
    band = (bw > 0.05) & (bw < 0.95) & ~miss
    lum_c = col.mean(1)
    gains = []
    if opt("--base-zmin", 0.0) > 0:
        band = band & False  # face-only base: leave the views' colours as they are
    for sel in (band & (lum_c < 0.3), band & (lum_c >= 0.3)):
        g = np.median(base_c[sel], 0) / np.maximum(np.median(col[sel], 0), 1e-3) if sel.sum() > 200 else np.ones(3)
        gains.append(np.clip(g, 0.6, 1.6))
    print("colour gains dark", gains[0].round(2), "light", gains[1].round(2))
    t = np.clip((lum_c - 0.2) / 0.2, 0, 1)[:, None]
    col = col * (gains[0] * (1 - t) + gains[1] * t)
    col = np.where(miss[:, None], base_c, col)
    col = base_c * bw[:, None] + col * (1 - bw[:, None])
    miss = miss & (bw <= 0)
print("unpainted texels", int(miss.sum()))
if miss.any():
    from scipy.spatial import cKDTree
    kd = cKDTree(Pt[~miss])
    dist, nn = kd.query(Pt[miss], k=12)
    wk = 1.0 / (dist + 1e-3)
    col[miss] = (col[~miss][nn] * wk[..., None]).sum(1) / wk.sum(1, keepdims=True)
    miss[:] = False
img = np.zeros((TEX, TEX, 3), np.float32)
painted = np.zeros((TEX, TEX), bool)
idx = np.argwhere(cov)
img[idx[~miss, 0], idx[~miss, 1]] = col[~miss]
painted[idx[~miss, 0], idx[~miss, 1]] = True
# fill unpainted texels (covered or not) from the nearest painted one, so seams and gutters bleed
_, (iy, ix) = ndimage.distance_transform_edt(~painted, return_indices=True)
img = img[iy, ix]
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(out)
print("saved", out)

# ── clean dark smudges on the light trousers (shadows/edges baked into the photos) ──
import cv2
med = cv2.medianBlur((np.clip(img, 0, 1) * 255).astype(np.uint8), 31).astype(np.float32) / 255
lum_i = img.mean(-1)
lum_m = med.mean(-1)
lav = (lum_m > 0.55) & (med[..., 2] > med[..., 1] + 0.03) & (med[..., 0] > med[..., 1])
bad = lav & (lum_i < lum_m * 0.86)
bad = cv2.dilate(bad.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
soft = cv2.GaussianBlur(bad.astype(np.float32), (0, 0), 2)[..., None]
img = img * (1 - soft) + med * soft
print("cleaned smudge texels", int(bad.sum()))
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(out)

# ── detail normal map: folds and weave from the photos' own shading ──
import cv2
lum = img @ np.array([0.299, 0.587, 0.114], np.float32)
hp = lum - cv2.GaussianBlur(lum, (0, 0), 6)
hp = cv2.GaussianBlur(hp, (0, 0), 0.8)
strength = np.full((TEX, TEX), 5.0, np.float32)
strength[cov & (pos[..., 2] > 0.84 * H)] = 1.2  # keep the face smooth
strength = cv2.GaussianBlur(strength, (0, 0), 4)
h = hp * strength
dx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3)
dy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3)
nm = np.stack([-dx, dy, np.ones_like(dx)], -1)
nm /= np.linalg.norm(nm, axis=-1, keepdims=True)
nout = out.replace(".png", "_normal.png")
Image.fromarray(((nm * 0.5 + 0.5) * 255).astype(np.uint8)).save(nout)
print("saved", nout)
