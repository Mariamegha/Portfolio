"""Put the real face (from a photo) onto the statue reference cut-out.

3-point affine (both eyes + mouth centre) from the photo to the reference face, luminance
matched to the reference lighting while keeping the photo's own skin tone, feathered into an
ellipse. The reference's dyed-looking hair streaks are toned down to natural dark hair.

python face_transfer.py <cutout.png> <photo.jpg> <out.png> \
    --ref  ex1,ey1 ex2,ey2 mx,my   (eyes + mouth centre in the cut-out, px)
    --src  ex1,ey1 ex2,ey2 mx,my   (same landmarks in the photo, px)
    [--ellipse cx,cy,rx,ry] [--keep-tone 0.7]
"""
import sys

import numpy as np
from PIL import Image, ImageFilter


def pts(flag):
    i = sys.argv.index(flag)
    return np.array([[float(v) for v in sys.argv[i + k].split(",")] for k in (1, 2, 3)])


def arg(flag, default):
    return sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv else default


cut = Image.open(sys.argv[1]).convert("RGBA")
photo = Image.open(sys.argv[2]).convert("RGB")
try:  # Denoise the small, compressed source face before warping (edge-preserving).
    import cv2

    arr = cv2.cvtColor(np.asarray(photo), cv2.COLOR_RGB2BGR)
    arr = cv2.fastNlMeansDenoisingColored(arr, None, h=4, hColor=4, templateWindowSize=5, searchWindowSize=15)
    # (no extra bilateral pass: it smears the eyes at this size)
    photo = Image.fromarray(cv2.cvtColor(arr, cv2.COLOR_BGR2RGB))
except ImportError:
    photo = photo.filter(ImageFilter.GaussianBlur(0.7))
out = sys.argv[3]
ref, src = pts("--ref"), pts("--src")
cx, cy, rx, ry = (float(v) for v in arg("--ellipse", "540,138,31,41").split(","))
keep_tone = float(arg("--keep-tone", "0.55"))

# Affine mapping output (reference) px -> photo px, exact through the 3 landmark pairs.
A = np.c_[ref, np.ones(3)]
M = np.linalg.solve(A, src)  # 3x2
coeffs = (M[0, 0], M[1, 0], M[2, 0], M[0, 1], M[1, 1], M[2, 1])
# Supersample the warp (2x) for a cleaner resample of a small source face.
W, H = cut.size
S = 2
big = photo.transform(
    (W * S, H * S),
    Image.AFFINE,
    (coeffs[0] / S, coeffs[1] / S, coeffs[2], coeffs[3] / S, coeffs[4] / S, coeffs[5]),
    resample=Image.BICUBIC,
)
warped = big.resize((W, H), Image.LANCZOS)
warped = warped.filter(ImageFilter.UnsharpMask(radius=0.8, percent=45, threshold=3))

base = np.asarray(cut).astype(np.float32) / 255
face = np.asarray(warped).astype(np.float32) / 255

yy, xx = np.mgrid[0:H, 0:W]
d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
mask = np.clip((1.0 - d) / 0.6, 0, 1)  # wide feathered ellipse
mask = mask * mask * (3 - 2 * mask)
inner = d < 0.85


def lum(c):
    return c[..., 0] * 0.299 + c[..., 1] * 0.587 + c[..., 2] * 0.114


def to_ycc(c):
    y = lum(c)
    return y, (c[..., 2] - y) * 0.564, (c[..., 0] - y) * 0.713


def from_ycc(y, cb, cr):
    r = y + 1.403 * cr
    b = y + 1.773 * cb
    g = (y - 0.299 * r - 0.114 * b) / 0.587
    return np.stack([r, g, b], -1)


# Match the photo face to the reference lighting in YCbCr: brightness/contrast from the
# reference, colour from the photo (so the real skin tone survives), nudged towards the
# reference only enough that the seam with the neck disappears.
yr, cbr, crr = to_ycc(base[..., :3])
yf, cbf, crf = to_ycc(face)
mr, sr = yr[inner].mean(), yr[inner].std()
mf, sf = yf[inner].mean(), yf[inner].std()
y_new = (yf - mf) / (sf + 1e-6) * sr * 1.0 + mr
cb_new = cbf + (cbr[inner].mean() - cbf[inner].mean()) * (1 - keep_tone)
cr_new = crf + (crr[inner].mean() - crf[inner].mean()) * (1 - keep_tone)
face_lit = np.clip(from_ycc(y_new, cb_new, cr_new), 0, 1)

# Hair strands lying across the cheeks in the photo read as dark smudges on the statue:
# below brow level, in the outer ring of the face, fill clearly-dark pixels from the skin.
import cv2

lf = lum(face_lit)
skin_y = np.median(lf[d < 0.3])
eyes = np.zeros_like(d, bool)
for ex, ey in ref[:2]:
    eyes |= ((xx - ex) / 17) ** 2 + ((yy - ey) / 11) ** 2 < 1
strand = (lf < skin_y * 0.7) & (d > 0.3) & (d < 1.15) & (yy > cy - ry * 0.5) & ~eyes
strand = cv2.dilate(strand.astype(np.uint8), np.ones((5, 5), np.uint8))
face_lit = cv2.inpaint((face_lit * 255).astype(np.uint8), strand, 9, cv2.INPAINT_TELEA).astype(np.float32) / 255
print("filled", int(strand.sum()), "hair-strand px")

res = base.copy()
res[..., :3] = base[..., :3] * (1 - mask[..., None]) + face_lit * mask[..., None]

# Natural hair: mute golden/purple streaks, but never on the face, neck or shirt.
rgb = res[..., :3]
mx, mn = rgb.max(-1), rgb.min(-1)
sat = (mx - mn) / (mx + 1e-4)
exclude = (d < 1.35) | ((np.abs(xx - cx) < rx * 0.95) & (yy > cy) & (yy < cy + ry * 2.6))
zone = (base[..., 3] > 0.5) & ~exclude & (yy < cy + ry * 6)
purple = zone & (rgb[..., 2] >= rgb[..., 0] * 0.85) & (sat > 0.22)
golden = zone & (yy < cy + ry * 2.4) & (mx > 0.3) & (rgb[..., 0] > rgb[..., 2])
y_h = lum(rgb)[..., None]
natural = np.clip(y_h * 0.5, 0, 0.22) * np.array([1.0, 0.86, 0.84]) + 0.01
w = (np.where(purple | golden, 0.8, 0.0))[..., None]
w = np.asarray(Image.fromarray((w[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)[..., None] / 255
if "--no-hair-mute" not in sys.argv:
    res[..., :3] = rgb * (1 - w) + natural * w

Image.fromarray((np.clip(res, 0, 1) * 255).astype(np.uint8)).save(out)
prev = Image.new("RGBA", cut.size, (128, 128, 128, 255))
prev.alpha_composite(Image.open(out))
prev.crop((int(cx - rx * 3), int(cy - ry * 2.4), int(cx + rx * 3), int(cy + ry * 2.8))).resize((600, 690), Image.LANCZOS).convert("RGB").save(out.replace(".png", "_face.jpg"), quality=92)
print("saved", out)
