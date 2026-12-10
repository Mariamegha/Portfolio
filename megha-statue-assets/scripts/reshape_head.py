"""Hand-tuned reshape of the statue's face toward the real face (run inside Blender).

The generated head has a long lower face and a V-shaped jaw. Measured in eye-distance
units, mouth->chin is 0.79 on the statue vs ~0.65 in the front selfie, and the selfie's
jaw stays rounder toward the chin. This applies smooth, localized deformations to the
already-textured mesh (the UVs move with it, so the baked face moves too):

  1. shorten: lift the chin toward the mouth
  2. widen:   push the lower cheeks/jaw outward, most at chin level, none at the eyes
  3. cheeks:  slight forward fullness of the lower cheeks

Coordinates come from the projection fit (u = sx*X + bu, v = sz*Z + bv) and landmarks
measured on the 2K reference, so the script is repeatable.

blender -b in.blend --python reshape_head.py -- out.blend [--shorten 0.18] [--widen 0.14]
"""
import sys
from pathlib import Path

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :]
out_blend = Path(argv[0]).resolve()


def opt(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


SHORTEN = opt("--shorten", 0.18)  # fraction of mouth->chin removed
WIDEN = opt("--widen", 0.14)  # lateral scale added at chin level
CHEEK = opt("--cheek", 0.004)  # forward fullness (m) at lower cheeks

# Landmarks (object space, metres), from the 2K reference + work/fit2.json
X0 = 0.0733  # face centre line
Z_EYE = 1.830
Z_MOUTH = 1.750
Z_CHIN = 1.694
HALF_W = 0.105  # lateral reach of the edit (face half-width ~0.085 + margin)

obj = bpy.data.objects["MeghaStatue"]
me = obj.data
co = np.array([v.co[:] for v in me.vertices])
X, Y, Z = co[:, 0], co[:, 1], co[:, 2]


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


# Front of the head only: the camera looks along +Y in object space (glTF +Z faces it, so
# the face sits at smaller Y). Head centre depth from vertices around the face.
near = (np.abs(X - X0) < 0.09) & (np.abs(Z - (Z_EYE + Z_CHIN) / 2) < 0.08)
y_c = float(np.median(Y[near]))
front = smooth((y_c - Y) / 0.03 + 0.5)  # 0 behind the head centre, 1 at the face

lat = 1 - smooth((np.abs(X - X0) - HALF_W * 0.6) / (HALF_W * 0.6))  # lateral window
w = front * lat

# 1. shorten: chin lifts toward the mouth; the neck below follows, fading out over 6 cm
span = Z_MOUTH - Z_CHIN
lift_at_chin = SHORTEN * span
dz = np.where(
    Z >= Z_MOUTH,
    0.0,
    np.where(
        Z >= Z_CHIN,
        lift_at_chin * (Z_MOUTH - Z) / span,
        lift_at_chin * (1 - smooth((Z_CHIN - Z) / 0.06)),
    ),
)
# fade the lift out smoothly above the mouth to avoid a crease
dz *= 1 - smooth((Z - Z_MOUTH + 0.01) / 0.02)

# 2. widen: 0 at the eyes, WIDEN at chin level, back to 0 down the neck
k = np.where(
    Z >= Z_CHIN,
    WIDEN * smooth((Z_EYE - Z) / (Z_EYE - Z_CHIN)),
    WIDEN * (1 - smooth((Z_CHIN - Z) / 0.05)),
)
dx = (X - X0) * k

# 3. lower-cheek fullness: a soft bump either side of the mouth
r = np.hypot((np.abs(X - X0) - 0.05) / 0.035, (Z - (Z_MOUTH - 0.005)) / 0.04)
dy = -CHEEK * np.exp(-(r**2))

co[:, 0] += dx * w
co[:, 1] += dy * w
co[:, 2] += dz * w
me.vertices.foreach_set("co", co.ravel())
me.update()

moved = np.hypot(np.hypot(dx * w, dy * w), dz * w)
print(f"RESHAPED {int((moved > 1e-4).sum())} verts, max {moved.max() * 1000:.1f} mm, head centre y {y_c:.3f}")
bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)
print("SAVED", out_blend)
