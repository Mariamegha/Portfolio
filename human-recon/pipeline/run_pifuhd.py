"""Run PIFuHD (facebookresearch/pifuhd, CC BY-NC 4.0) on one prepared RGBA photo, CPU or GPU.

Writes out.npz with the raw occupancy mesh in image space: x right, y up, z towards the camera,
all in [-1, 1], plus the predicted front/back normal maps.

python run_pifuhd.py photo.png out.npz [--res 256]
"""
import argparse
import sys
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "repos/pifuhd"))
from lib.mesh_util import reconstruction  # noqa: E402
from lib.model import HGPIFuMRNet, HGPIFuNetwNML  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("src")
p.add_argument("dst")
p.add_argument("--res", type=int, default=256)
p.add_argument("--ckpt", default=str(ROOT / "models/pifuhd/pifuhd.pt"))
a = p.parse_args()

dev = torch.device("cuda" if torch.cuda.is_available() else "cpu")
t0 = time.time()


def log(*m):
    print(f"[{time.time() - t0:6.0f}s]", *m, flush=True)


# The official file is an old-style pickle: allow only tensors and the option namespace, and keep
# a slim weights-only copy that can be memory-mapped on small machines.
slim = Path(a.ckpt).with_suffix(".slim.pt")
with torch.serialization.safe_globals([argparse.Namespace]):
    if not slim.exists():
        full = torch.load(a.ckpt, map_location="cpu", weights_only=True)
        torch.save({k: full[k] for k in ("opt", "opt_netG", "model_state_dict")}, slim)
        del full
    state = torch.load(slim, map_location="cpu", weights_only=True, mmap=True)
netG = HGPIFuNetwNML(state["opt_netG"], "orthogonal")
net = HGPIFuMRNet(state["opt"], netG, "orthogonal")
net.load_state_dict(state["model_state_dict"], assign=True)
del state
net.to(dev).eval()
log("model loaded on", dev)

im = Image.open(a.src).convert("RGBA")
grey = Image.new("RGBA", im.size, (128, 128, 128, 255))
grey.alpha_composite(im)


def tensor(size):
    x = np.asarray(grey.convert("RGB").resize((size, size), Image.LANCZOS), np.float32) / 127.5 - 1
    return torch.from_numpy(x.transpose(2, 0, 1).copy())[None].to(dev)


calib = torch.diag(torch.tensor([1.0, -1.0, 1.0, 1.0]))[None].to(dev)
with torch.no_grad():
    net.filter_global(tensor(512))
    log("coarse features")
    net.filter_local(tensor(1024)[:, None])
    log("fine features")
    verts, faces, _, _ = reconstruction(net, dev, calib, a.res, None, None, 0.5, use_octree=True, num_samples=50000)
log("surface", verts.shape, faces.shape)
nml = {k: getattr(net.netG, k)[0].cpu().numpy() for k in ("nmlF", "nmlB") if getattr(net.netG, k, None) is not None}
np.savez_compressed(a.dst, verts=verts.astype(np.float32), faces=faces.astype(np.int32), **nml)
log("saved", a.dst)
