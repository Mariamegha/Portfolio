"""PIFuHD mesh + photos -> cleaned, levelled, textured OBJ. Runs locally.

Front-facing surface = observed (coloured from the photo). Back-facing surface = inferred
(geometry guessed by PIFuHD, colours made from the same clothes and hair).

python build_statue.py mesh.npz front2k.png selfie.jpg out_dir
"""
import sys
from pathlib import Path

import cv2
import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage, sparse

npz, photo, selfie, out = sys.argv[1:5]
out = Path(out)
out.mkdir(parents=True, exist_ok=True)
S = 2048  # photo canvas; mesh x,y in [-1, 1] span it


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ── Geometry ────────────────────────────────────────────────────────────────
d = np.load(npz)
m = trimesh.Trimesh(d["verts"], d["faces"])
m = max(m.split(only_watertight=False), key=lambda q: len(q.faces))
if m.volume < 0:
    m.invert()
trimesh.smoothing.filter_taubin(m, lamb=0.5, nu=-0.53, iterations=25)  # voxel steps
m = m.simplify_quadric_decimation(face_count=90000)
V, F = np.array(m.vertices), np.array(m.faces)

# The low-resolution photo face leaves ridges around eyes and mouth: relax the face only.
px = (V[:, 0] + 1) / 2 * S
py = (1 - V[:, 1]) / 2 * S
face_w = np.clip(1.25 - np.hypot((px - 1043) / 62, (py - 325) / 78), 0, 1) ** 0.5 * (m.vertex_normals[:, 2] > 0)
e = m.edges_unique
A = sparse.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(V),) * 2).tocsr()
deg = np.asarray(A.sum(1)).ravel()[:, None]
for _ in range(14):
    V += 0.5 * face_w[:, None] * (A @ V / deg - V)
photo_xy = V[:, :2].copy()  # UVs come from photo space, before the pose is levelled

# The camera looked down, so the feet point down: shear the lower legs level with the floor.
w = 1 - sstep(-0.50, 0.15, V[:, 1])
V[:, 1] += 0.36 * w * (V[:, 2] - 0.02)
low = V[:, 1] < -0.45
mid = np.median(V[low, 0])
for side in (V[:, 0] < mid, V[:, 0] >= mid):
    foot = side & low
    floor = np.percentile(V[foot, 1], 0.5)
    print("foot floor", round(floor, 3))
    V[side, 1] += (-0.76 - floor) * (1 - sstep(-0.60, 0.0, V[side, 1]))
V[:, 1] = np.maximum(V[:, 1], -0.76)  # flat soles
print("mesh", V.shape, F.shape, "height", round(np.ptp(V[:, 1]), 3))

# ── Colour sources ──────────────────────────────────────────────────────────
rgba = np.asarray(Image.open(photo).convert("RGBA")).astype(np.float32)
rgb, alpha = rgba[..., :3] / 255, rgba[..., 3] / 255
Y, X = np.mgrid[:S, :S]
solid = ndimage.binary_erosion(alpha > 0.6, iterations=5)
lum = rgb.mean(2)
hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
good = solid.copy()
jeans = (Y > 835) & (Y < 1690)
good &= ~(jeans & (lum < 0.17) & (X > 880) & (X < 1180) & (Y > 930))  # dark background by the legs
good &= ~((Y > 900) & (lum > 0.62))  # white letters between arm and leg
hair_zone = (Y < 600) & (X > 1105 + np.clip(Y - 380, 0, 300) * 0.05) & (X < 1300)
good &= ~(hair_zone & ((lum > 0.2) | (rgb[..., 1] > rgb[..., 0] * 1.04)))  # window light in the hair


# Materials, from position and colour in the photo.
SKIN, HAIR, SHIRT, JEANS, SHOE = range(5)
hue = hsv[..., 0]
skinny = ((hue < 34) | (hue > 345)) & (hsv[..., 1] > 0.22) & (lum > 0.17)
hand = (Y > 868) & (Y < 1140) & ((X < 885) | (X > 1172))
mat = np.full((S, S), SHIRT)
mat[(Y > 806) & (X > 876) & (X < 1182)] = JEANS
mat[Y > 925] = JEANS
mat[hand & (skinny | (Y > 918))] = SKIN
mat[(Y < 428) & ((Y < 408) | (X > 1000))] = HAIR
fall = (X > 1083 - 0.05 * (Y - 420)) & (X < 1178) & (Y >= 420) & (Y < 590 + 12 * np.sin(X / 7.0) + 8 * np.sin(X / 3.1))
mat[fall] = HAIR
neck = (Y > 380) & (Y < 530) & (X > 965) & (X < 1100)
mat[ndimage.binary_opening(neck & skinny, iterations=2)] = SKIN
mat[Y > 1700] = SHOE
mat[ndimage.binary_opening((Y > 1655) & (Y < 1800) & skinny & (hsv[..., 1] > 0.3), iterations=2)] = SKIN
near = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True)
mat = mat[near[0], near[1]]  # carry labels and colours past the silhouette
depth_in = ndimage.distance_transform_edt(good)  # pixels inside the clean silhouette

# JPEG colour blocks: keep the sharp brightness, smooth the colour.
ycc = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb)
gw = cv2.GaussianBlur(good.astype(np.float32), (0, 0), 3) + 1e-4
for c in (1, 2):
    ycc[..., c] = cv2.GaussianBlur((ycc[..., c] * good).astype(np.float32), (0, 0), 3) / gw
photo_c = np.clip(cv2.cvtColor(ycc, cv2.COLOR_YCrCb2RGB), 0, 1)[near[0], near[1]]
photo_c = photo_c**0.78 * 1.04  # the photo is back-lit: open the shadows
rng = np.random.default_rng(3)
strand = ndimage.gaussian_filter(rng.standard_normal((S, S)).astype(np.float32), (60, 1.5))
strand /= strand.std()
strand = np.clip(1 + 0.15 * strand, 0.6, 1.5)[..., None]
HAIR_RGB, SHIRT_RGB = np.array([0.112, 0.088, 0.086]), np.array([0.200, 0.112, 0.148])


def low(mask, sig):
    """Average colour of one material around each pixel."""
    k = (mask & (depth_in > 5)).astype(np.float32)
    n = cv2.GaussianBlur(k, (0, 0), sig)[..., None]
    mean = photo_c[k > 0].mean(0) if k.any() else np.zeros(3)
    return (cv2.GaussianBlur((photo_c * k[..., None]).astype(np.float32), (0, 0), sig) + mean * 2e-3) / (n + 2e-3)


front = np.zeros_like(photo_c)
for c, sig in ((SKIN, 14), (HAIR, 30), (SHIRT, 40), (JEANS, 34), (SHOE, 24)):
    mk = mat == c
    lo = low(mk, sig)
    ratio = np.clip(photo_c.mean(2, keepdims=True) / np.maximum(lo.mean(2, keepdims=True), 0.02), 0.6, 1.6)
    if c == HAIR:
        base, col = HAIR_RGB * strand, HAIR_RGB * ratio**0.5 * strand
    elif c == SHIRT:
        base, col = SHIRT_RGB * np.ones_like(lo), SHIRT_RGB * ratio
    else:
        base, col = lo, photo_c
    lim = (3, 9) if c == SKIN else (6, 20)
    inside = sstep(*lim, depth_in)[..., None]  # grazing rim: plain material, no streaks
    front += mk[..., None] * (col * inside + base * (1 - inside))
seam = cv2.GaussianBlur(front.astype(np.float32), (0, 0), 1.6)
bd = ndimage.gaussian_filter((ndimage.maximum_filter(mat, 3) != ndimage.minimum_filter(mat, 3)).astype(np.float32), 2)
bd = np.clip(bd * 4, 0, 1)[..., None]
front = np.clip(front * (1 - bd) + seam * bd, 0, 1)

# Sharp face: mirror selfie flipped back, placed by eyes and mouth.
sf = np.asarray(Image.open(selfie).convert("RGB")).astype(np.float32)[:, ::-1] / 255
W = sf.shape[1]
src = np.float32([[W - 430, 546], [W - 354, 529], [W - 376, 615]])
dst = np.float32([[1019, 301], [1074, 300], [1039, 360]])
M, _ = cv2.estimateAffinePartial2D(src, dst, method=cv2.LMEDS)
sc = np.hypot(M[0, 0], M[0, 1])
print("selfie scale", round(float(sc), 3), "roll", round(float(np.degrees(np.arctan2(M[1, 0], M[0, 0]))), 1))
K = 2  # head is worked at twice the photo canvas
hx0, hy0, hx1, hy1 = 900, 170, 1220, 480
up = cv2.resize(front[hy0:hy1, hx0:hx1], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
M2 = M.copy() * K
M2[:, 2] -= np.array([hx0, hy0]) * K
warped = cv2.warpAffine(sf, M2, (up.shape[1], up.shape[0]), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
hy, hx = np.mgrid[: up.shape[0], : up.shape[1]] / K
hx, hy = hx + hx0, hy + hy0
oval = np.hypot((hx - 1046) / 64, (hy - 315) / 87)
fm = 1 - sstep(0.86, 1.03, oval)
core = oval < 0.7
tone = np.median(warped[core], 0)
print("face tone", (tone * 255).round())
head = up * (1 - fm[..., None]) + warped * fm[..., None]

# Bring the remaining skin (neck, hands, ankles) to the same tone as the face.
skin = mat == SKIN
gain = np.clip(tone * 0.95 / np.maximum(np.median(front[skin & (depth_in > 4)], 0), 1e-3), 0.75, 1.7)
print("skin gain", gain.round(2))
sw = ndimage.gaussian_filter(skin.astype(np.float32), 1.5)[..., None]
front = np.clip(front * (1 + (gain - 1) * sw), 0, 1)
hw = cv2.resize(sw[hy0:hy1, hx0:hx1, 0], (up.shape[1], up.shape[0]))[..., None]
head = np.clip(head * (1 + (gain - 1) * hw * (1 - fm[..., None])), 0, 1)

# Back: same clothes, with the face, neckline, fly and front hair replaced.
back = front.copy()
cloth = cv2.GaussianBlur(rng.standard_normal((S, S)).astype(np.float32), (0, 0), 1.2)
cloth = 1 + 0.035 * (cloth / cloth.std())[..., None]
torso = ((1 - sstep(800, 812, Y)) * sstep(900, 925, X) * (1 - sstep(1165, 1190, X)))[..., None]
back = back * (1 - torso) + SHIRT_RGB * cloth * torso
hip = (sstep(835, 850, Y) * (1 - sstep(960, 1010, Y)) * sstep(925, 940, X) * (1 - sstep(1060, 1080, X)))[..., None]
back = back * (1 - hip) + low(mat == JEANS, 34) * cloth * hip
heel = ndimage.gaussian_filter(((mat == SKIN) & (Y > 1600)).astype(np.float32), 2)[..., None]
back = back * (1 - heel) + low(mat == SHOE, 24) * heel
edge = 625 + ndimage.gaussian_filter1d(rng.standard_normal(S), 4)[None] * 40 - 0.0035 * (X - 1050) ** 2
hm = (1 - sstep(-30, 14, Y - edge))[..., None]
back = np.clip(back * (1 - hm) + HAIR_RGB * strand * hm, 0, 1)

# ── Atlas: front body | back body | front head ──────────────────────────────
T = 2048
X0, X1, Y0, Y1 = 730, 1320, 160, 1890  # photo pixels covered by the body charts
BW = 800
atlas = np.zeros((T, T, 3), np.float32)
for i, im in enumerate((front, back)):
    atlas[:, i * BW : (i + 1) * BW] = cv2.resize(im[Y0:Y1, X0:X1].astype(np.float32), (BW, T), interpolation=cv2.INTER_CUBIC)
HW = T - 2 * BW
HH = round(HW * (hy1 - hy0) / (hx1 - hx0))
atlas[:HH, 2 * BW :] = cv2.resize(head.astype(np.float32), (HW, HH), interpolation=cv2.INTER_AREA)
Image.fromarray((np.clip(atlas, 0, 1) * 255).astype(np.uint8)).save(out / "albedo.png")

tri = trimesh.Trimesh(V, F, process=False)
facing = trimesh.Trimesh(np.c_[photo_xy, V[:, 2]], F, process=False).face_normals[:, 2]
adj = tri.face_adjacency
G = sparse.coo_matrix((np.ones(len(adj) * 2), (np.r_[adj[:, 0], adj[:, 1]], np.r_[adj[:, 1], adj[:, 0]])), (len(F),) * 2).tocsr()
score = facing + 0.0
for _ in range(6):
    score = 0.5 * score + 0.5 * (G @ score) / np.maximum(np.asarray(G.sum(1)).ravel(), 1)
chart = np.where(score > -0.02, 0, 1)
PX = (photo_xy[:, 0] + 1) / 2 * S
PY = (1 - photo_xy[:, 1]) / 2 * S
inhead = ((PX > hx0 + 3) & (PX < hx1 - 3) & (PY > hy0 + 3) & (PY < hy1 - 3))[F].all(1)
chart[(chart == 0) & inhead] = 2
print("front / back / head faces", np.bincount(chart))
nv, nuv, remap = [], [], np.full((3, len(V)), -1)
F2 = np.empty_like(F)
uvs = []
for c in range(3):
    used = np.unique(F[chart == c])
    remap[c, used] = np.arange(len(used)) + sum(len(q) for q in nv)
    nv.append(used)
    if c < 2:
        u = (PX[used] - X0) / (X1 - X0) * BW + c * BW
        v = (PY[used] - Y0) / (Y1 - Y0) * T
        u = np.clip(u, c * BW + 2, (c + 1) * BW - 2)
    else:
        u = 2 * BW + (PX[used] - hx0) / (hx1 - hx0) * HW
        v = (PY[used] - hy0) / (hy1 - hy0) * HH
    uvs.append(np.c_[u / T, 1 - v / T])
    F2[chart == c] = remap[c][F[chart == c]]
src_v = np.concatenate(nv)
uv = np.concatenate(uvs)
# Positions and UVs are indexed separately, so the surface stays welded across chart borders.
with open(out / "statue.obj", "w") as f:
    f.writelines("v %.6f %.6f %.6f\n" % tuple(p) for p in V)
    f.writelines("vt %.6f %.6f\n" % tuple(p) for p in uv)
    f.writelines("f %d/%d %d/%d %d/%d\n" % tuple(np.c_[a + 1, b + 1].ravel()) for a, b in zip(F, F2))
print("saved", out)
