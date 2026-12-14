"""Cut one person out of a photo and centre them on a square canvas for PIFuHD (runs locally).

python prepare_photo.py photo.jpg out.png --crop x0,y0,x1,y1 [--fill 0.82] [--size 1024]
"""
import argparse

import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage

p = argparse.ArgumentParser()
p.add_argument("src")
p.add_argument("dst")
p.add_argument("--crop", required=True)
p.add_argument("--fill", type=float, default=0.82, help="figure height / canvas")
p.add_argument("--size", type=int, default=1024)
a = p.parse_args()

im = Image.open(a.src).convert("RGB").crop(tuple(map(int, a.crop.split(","))))
k = 2000 / im.height
im = im.resize((round(im.width * k), 2000), Image.LANCZOS)
cut = np.array(remove(im, session=new_session("u2net_human_seg")))
solid = cut[..., 3] > 110
lab, n = ndimage.label(solid)
solid = lab == 1 + np.argmax(ndimage.sum(solid, lab, range(1, n + 1)))
alpha = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(solid, iterations=2).astype(float), 1.2), 0, 1)
out = Image.fromarray(np.dstack([np.array(im), (alpha * 255).astype(np.uint8)]))
out = out.crop(out.getbbox())
side = round(out.height / a.fill)
canvas = Image.new("RGBA", (side, side))
canvas.paste(out, ((side - out.width) // 2, (side - out.height) // 2))
canvas.resize((a.size, a.size), Image.LANCZOS).save(a.dst)
print("saved", a.dst, "figure", out.size)
