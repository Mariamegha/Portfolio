"""Image -> 3D on free Hugging Face Spaces, anonymously (token=False: no account quota used).

usage: python generate.py <space> <cutout.png> <out_dir> [resolution] [--api]
  --api   only print the Space's named endpoints and exit
"""
import json
import shutil
import sys
import time
from pathlib import Path

from gradio_client import Client, handle_file


def gradio_path(x):
    """A file path out of whatever gradio_client handed back (str, or nested dicts/lists)."""
    if isinstance(x, (list, tuple)):
        for item in x:
            try:
                return gradio_path(item)
            except TypeError:
                continue
    if isinstance(x, dict):
        x = x.get("path") or x.get("value") or x.get("name") or x.get("model")
        if isinstance(x, (dict, list, tuple)):
            return gradio_path(x)
    if not isinstance(x, str):
        raise TypeError(f"no file path in gradio result: {x!r}")
    return x


space, img, out = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
extra = [a for a in sys.argv[4:] if not a.startswith("--")]
out.mkdir(parents=True, exist_ok=True)

for attempt in range(6):
    try:
        client = Client(space, token=False, verbose=False)
        break
    except Exception as e:  # huggingface.co intermittently resets connections from this network
        print(f"connect attempt {attempt + 1} failed: {type(e).__name__}")
        time.sleep(5 + attempt * 5)
else:
    raise SystemExit("could not connect")

api = client.view_api(return_format="dict", print_info=False)["named_endpoints"]
if "--api" in sys.argv:
    for name, ep in api.items():
        params = [(p["parameter_name"], p.get("python_type", {}).get("type"), p.get("parameter_default")) for p in ep["parameters"]]
        print(name, json.dumps(params, default=str))
    sys.exit(0)

t0 = time.time()
tag = space.split("/")[-1]
if space.startswith("tencent/Hunyuan3D-2"):
    octree = int(extra[0]) if extra else 380
    common = dict(image=handle_file(str(img)), steps=50, guidance_scale=5.5, seed=2107, randomize_seed=False, octree_resolution=octree, check_box_rembg=False, num_chunks=8000)
    try:
        res = client.predict(**common, api_name="/generation_all")
        textured = gradio_path(res[1])
    except Exception as e:  # textured path is known to fail server-side; fall back to shape
        print("generation_all failed:", e)
        res = client.predict(**common, api_name="/shape_generation")
        textured = None
    shape = gradio_path(res[0])
    shutil.copy(shape, out / f"{tag}_shape{Path(shape).suffix}")
    if textured:
        shutil.copy(textured, out / f"{tag}_textured{Path(textured).suffix}")
elif space == "microsoft/TRELLIS.2":
    # Our RGBA cut-out has real alpha, so the Space keeps it and skips its (CC BY-NC) remover.
    if "/start_session" in api:
        client.predict(api_name="/start_session")
    res = client.predict(
        image=handle_file(str(img)),
        seed=2107,
        resolution=extra[0] if extra and extra[0] in ("512", "1024", "1536") else "512",
        decimation_target=400000,
        texture_size=2048,
        api_name="/generate_glb",
    )
    print("result:", str(res)[:400])
    items = res if isinstance(res, (list, tuple)) else [res]
    glb = next(gradio_path(p) for p in items if str(gradio_path(p)).endswith(".glb"))
    shutil.copy(glb, out / f"{tag}.glb")
elif space == "trellis-community/TRELLIS":
    if "/start_session" in api:
        client.predict(api_name="/start_session")
    res = client.predict(
        image=handle_file(str(img)),
        multiimages=[],
        seed=2107,
        ss_guidance_strength=7.5,
        ss_sampling_steps=25,
        slat_guidance_strength=3.0,
        slat_sampling_steps=25,
        multiimage_algo="stochastic",
        mesh_simplify=0.9,
        texture_size=2048,
        api_name="/generate_and_extract_glb",
    )
    print("result:", str(res)[:400])
    glb = gradio_path(res[2]) if isinstance(res, (list, tuple)) and len(res) > 2 else gradio_path(res)
    shutil.copy(glb, out / f"{tag}.glb")
else:
    raise SystemExit(f"unknown space {space}")
print(f"done in {time.time() - t0:.0f}s ->", sorted(p.name for p in out.iterdir()))
