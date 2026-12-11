"""Multi-view shape (and texture if the Space allows) on tencent/Hunyuan3D-2mv, anonymously.

python generate_mv.py <front.png> <back.png> <left.png> <right.png> <out_dir> [--shape-only]
Views are the subject's own sides: <left> shows her left side (she faces screen-left).
"""
import shutil
import sys
import time
from pathlib import Path

from gradio_client import Client, handle_file

front, back, left, right, out = sys.argv[1:6]
shape_only = "--shape-only" in sys.argv
out = Path(out)
out.mkdir(parents=True, exist_ok=True)

for attempt in range(4):
    try:
        c = Client("tencent/Hunyuan3D-2mv", token=False)
        break
    except Exception as e:  # connection resets are common
        print("connect retry", attempt, e)
        time.sleep(10)
else:
    sys.exit("could not connect")

args = dict(
    caption=None,
    image=None,
    mv_image_front=handle_file(front),
    mv_image_back=handle_file(back),
    mv_image_left=handle_file(left),
    mv_image_right=handle_file(right),
    steps=30,
    guidance_scale=5.0,
    seed=1234,
    octree_resolution=380,
    check_box_rembg=True,
    num_chunks=8000,
    randomize_seed=False,
)
t = time.time()
endpoints = ["/shape_generation"] if shape_only else ["/generation_all", "/shape_generation"]
for ep in endpoints:
    try:
        res = c.predict(**args, api_name=ep)
    except Exception as e:
        print(ep, "failed:", str(e)[:300])
        continue
    files = [r for r in res if isinstance(r, str) and Path(r).suffix.lower() in (".glb", ".obj", ".ply")]
    saved = []
    for i, f in enumerate(files):
        dst = out / f"mv_{ep.strip('/')}_{i}{Path(f).suffix}"
        shutil.copy(f, dst)
        saved.append(dst.name)
    print(f"{ep} done in {time.time() - t:.0f}s -> {saved}")
    stats = [r for r in res if isinstance(r, dict)]
    if stats:
        print("stats", stats[0])
    break
