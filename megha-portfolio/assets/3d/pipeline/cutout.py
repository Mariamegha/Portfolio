"""Cut the figure out of the reference crop -> square RGBA PNG for image-to-3D.

Uses rembg with U^2-Net human segmentation (Apache-2.0), so the TRELLIS.2 Space never
falls back to its non-commercial background remover (it keeps any image with real alpha).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from rembg import new_session, remove

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
im = Image.open(src).convert("RGB")
# Drop the plinth edge under the shoes.
im = im.crop((0, 0, im.width, im.height - 14))

cut = remove(im, session=new_session(sys.argv[3] if len(sys.argv) > 3 else "u2net_human_seg"), post_process_mask=True)
a = np.array(cut)
alpha = a[..., 3]
# Keep only the largest connected blob (removes stray orbit-line fragments).
try:
    from scipy import ndimage

    lab, n = ndimage.label(alpha > 40)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = 1 + int(np.argmax(sizes))
        a[..., 3] = np.where(lab == keep, alpha, 0)
except ImportError:
    pass

cut = Image.fromarray(a)
bbox = cut.getbbox()
cut = cut.crop(bbox)
# Centre on a square transparent canvas with a 6% margin, 1024 px.
side = int(max(cut.size) * 1.12)
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
canvas.paste(cut, ((side - cut.width) // 2, (side - cut.height) // 2), cut)
canvas = canvas.resize((1024, 1024), Image.LANCZOS)
canvas.save(dst)

# Preview on grey for checking the matte.
prev = Image.new("RGBA", canvas.size, (128, 128, 128, 255))
prev.alpha_composite(canvas)
prev.convert("RGB").save(dst.with_name(dst.stem + "_preview.jpg"), quality=90)
print("saved", dst, "bbox", bbox)
