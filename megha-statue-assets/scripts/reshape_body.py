"""Re-carve the body to measured proportions: width and depth scaled by height (run in Blender).

The widths come from the full-length front photo (input/amazon-front.jpg). Depth is estimated,
because there is no side photo. Heights, head, face, UVs and textures are untouched, so this
runs on the assembled .blend, before rig_export.py.

blender -b --factory-startup --python reshape_body.py -- in.blend out.blend [--amount 1.0]
"""
import sys
from pathlib import Path

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :]
src, dst = (str(Path(a).resolve()) for a in argv[:2])
amount = float(argv[argv.index("--amount") + 1]) if "--amount" in argv else 1.0

# height (2 m figure), width scale, depth scale
PROFILE = np.array([
    (0.00, 0.96, 0.96),  # shoes
    (0.10, 0.92, 0.92),
    (0.25, 0.84, 0.84),  # shin
    (0.50, 0.79, 0.80),  # knee
    (0.70, 0.79, 0.80),  # thigh
    (0.88, 0.78, 0.80),  # upper thigh
    (1.02, 0.80, 0.80),  # hips
    (1.22, 0.83, 0.80),  # waist + forearms
    (1.40, 0.87, 0.82),  # chest + upper arms
    (1.54, 0.91, 0.88),  # shoulders
    (1.68, 1.00, 1.00),  # neck and up: unchanged
    (2.10, 1.00, 1.00),
])


def curve(z, col):
    """Profile column as a smooth function of height (linear interpolation, then blurred)."""
    g = np.linspace(-0.2, 2.2, 1201)
    v = np.interp(g, PROFILE[:, 0], PROFILE[:, col])
    k = np.exp(-0.5 * (np.arange(-60, 61) * 0.002 / 0.035) ** 2)
    v = np.convolve(np.pad(v, 60, mode="edge"), k / k.sum(), "valid")
    return np.interp(z, g, v)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


bpy.ops.wm.open_mainfile(filepath=src)
obj = bpy.data.objects["MeghaStatue"]
me = obj.data
co = np.empty(len(me.vertices) * 3)
me.vertices.foreach_get("co", co)
co = co.reshape(-1, 3)
unit = np.ptp(co[:, 2]) / 2.0  # the file may be in any scale: work on a 2 m figure
floor = co[:, 2].min()
co[:, 2] -= floor
co /= unit
x, y, z = co.T.copy()  # front is -Y

# Clasped hands: carving left a deep bulge in front of the hips. Pull it in first.
band = smoothstep(0.74, 0.86, z) * (1 - smoothstep(1.08, 1.20, z))
front = -0.13
y = np.where(y < front, y + band * (front - y) * 0.5, y)

sx = 1 + (curve(z, 1) - 1) * amount
sy = 1 + (curve(z, 2) - 1) * amount
# The hands themselves keep most of their width, so fingers don't look pinched.
hands = band * smoothstep(0.12, 0.17, -y) * (1 - smoothstep(0.07, 0.13, np.abs(x)))
sx = sx + (1 - sx) * 0.6 * hands
co[:, 0] = x * sx
co[:, 1] = y * sy
for h in (0.5, 0.7, 0.88, 1.0, 1.22, 1.4, 1.54):
    k = np.abs(z - h) < 0.01
    print(f"z {h:.2f}  width {np.ptp(x[k]):.3f} -> {np.ptp(co[k, 0]):.3f}   depth {np.ptp(y[k]):.3f} -> {np.ptp(co[k, 1]):.3f}")
co *= unit
co[:, 2] += floor
me.vertices.foreach_set("co", co.ravel())
me.update()
bpy.ops.wm.save_as_mainfile(filepath=dst, compress=True)
print("SAVED", dst)
