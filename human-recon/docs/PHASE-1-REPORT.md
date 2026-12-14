# Phase 1 report: 3D human reconstruction

14 December 2026. Based on reading the repositories and public model pages. **No reconstruction
model has been run yet**, so nothing here is claimed as integrated.

## Recommendation

1. **Prototype (Phase 2): PSHuman.** Single photo to textured mesh, strong face focus, permissive
   licence, and a public GPU demo that was online when checked.
2. **Multi-photo (Phase 3): UP2You.** Not on the original list; found through ReMu. It is made for
   ordinary photo collections of one person, which matches the photos available here.
3. **Run models on a cloud GPU.** This laptop cannot run either one.

## This computer

| | Found | Effect |
|---|---|---|
| GPU | Intel Iris Xe, no NVIDIA GPU | No CUDA, which nearly every model here needs |
| RAM | 15.7 GB | Enough for mesh clean-up, rigging, export and the viewer |
| Free disk | C: 51 GB, D: 80 GB | Enough for code; checkpoints add up quickly |
| Tools | Blender 5.3.1, Node, Python 3.13, WSL Ubuntu, Docker (not running) | Fine for everything except inference |

## Repository comparison

| Repository (commit) | Input | Output | Runs here? | Role |
|---|---|---|---|---|
| PSHuman (f2a6351) | 1 photo | Textured mesh (OBJ) | No | **Primary** |
| UP2You (added, not cloned) | Photo collection | Textured mesh, SMPL-X based | No | **Multi-photo** |
| SiTH (6401549) | 1 photo + OpenPose + SMPL-X | Textured mesh | No | Fallback |
| ECON (d8f4e8b) | 1 photo | Detailed geometry, SMPL-X based | No | Skip: older, restrictive licence |
| HumanLift (f898ee3) | 1 photo | Gaussian splats, **not a mesh** | No | Skip: does not give GLB/OBJ/FBX directly |
| ReMu (3cf1563) | 1 or more photos | Separate garment layers | No | Later, only if clothing layers are needed |
| PIFuHD (e47c4d9) | 1 photo | Geometry only, **no texture** | Possibly, slowly | Offline shape check |
| SMPL-X (1265df7) | Parameters | Body model, 54 joints | Yes, with model files | Skeleton and proportions |
| PyTorch3D (590f163) | - | Rendering library | Build from source | Dependency |
| VGGT (a288dd0) | Several photos of a **static** scene | Cameras, depth, points | Untested | Skip: poses differ between the photos |

## Dependency compatibility

| Project | Python | PyTorch | CUDA | Notable pins |
|---|---|---|---|---|
| PSHuman | 3.10 | 2.1.0 | 12.1 | kaolin 0.17.0, diffusers 0.27.2 |
| UP2You | 3.10 | 2.4.1 | 11.8 | kaolin 0.17.0, pytorch3d 0.7.8 |
| SiTH | not stated | 2.1.0 | 12.1 | kaolin 0.15.0, diffusers 0.24.0 |
| ReMu | 3.12 | 2.5.1 | 12.1 | kaolin 0.18.0, diffusers 0.31.0, GCC 12 |
| HumanLift | not stated | 2.0.1 (mmcv wheel) | 11.7 | mmcv-full < 1.6, numpy 1.23 |
| VGGT | not stated | 2.3.1 | - | - |

These pins conflict, so each model needs its own environment and runs as a separate service.
ReMu also contains a folder named `aux`, a reserved name on Windows, so it needs Linux or WSL.

## GPU and VRAM

| Model | Stated by the authors |
|---|---|
| PSHuman | Over 40 GB |
| SiTH | Tested on an RTX 3090 (24 GB card); minimum not stated |
| ReMu | Tested on an A100; minimum not stated |
| PIFuHD | 8 GB recommended |
| UP2You | Has a `inference_low_gpu.py` script; minimum not stated |
| HumanLift | Not stated; uses the 14B Wan2.1 video model, so expect a large GPU |

## Licences

This is a reading of the published licences, not legal advice.

| Project | Code | Weights | Portfolio site |
|---|---|---|---|
| PSHuman | MIT | CC BY 4.0 | **Clearest option**, with credit |
| UP2You | MIT | CC BY-NC-ND 4.0 | Non-commercial, no derivatives: ask the authors |
| SiTH | MIT | CC BY-NC 4.0 | Non-commercial only |
| ECON | Non-commercial research/art, no redistribution | Same | Risky |
| SMPL-X | Non-commercial research/education/art, no redistribution | Registration required | Do not ship its files |
| PIFuHD | CC BY-NC 4.0 | Same repository | Non-commercial only |
| HumanLift | Apache 2.0 | Not stated | Unclear |
| ReMu | MIT | None of its own | Depends on SiTH / UP2You / SMPL-X |
| PyTorch3D | BSD | - | Fine |
| VGGT | VGGT licence | Original NC; separate commercial checkpoint needs approval | - |

PSHuman's `with_smpl=false` mode avoids needing SMPL-X. Rigging can use our own Blender skeleton.

## Photos available

| Photos | Good for | Limits |
|---|---|---|
| `amazon-6.jpg` | Best full-body input (figure about 1,000 px tall) | Leaning, one arm out, face small and shadowed |
| `amazon-front.jpg`, `amazon-2.jpg` | Proportions, straight stance | Figure only about 530 px tall |
| `amazon-2` to `amazon-7`, `amazon-front` | Same outfit in several poses: suits UP2You | All roughly frontal |
| `selfie-9`, `selfie-8` | Face detail and skin tone | Different clothes |
| `selfie-12`, `-14`, `-16` | Face in profile | Seated |
| `selfie-15` | Hair and three-quarter back | Different clothes, cropped at the knee |

**No full-length side or back photo exists.** Those surfaces will be inferred by the model, and the
app must label them as inferred. Best improvement: four full-length photos (front, left, right,
back) in one outfit, even light, arms slightly away from the body, plus a sharp front face photo.

## Architecture

```mermaid
flowchart LR
  U[Web interface] --> A[image_ingestion]
  A --> B[image_quality_validation]
  B --> C[human_segmentation]
  C --> D[pose_and_camera_estimation]
  D --> Q[[Job queue]]
  Q --> P[PSHuman service<br/>cloud GPU]
  Q --> M[UP2You service<br/>cloud GPU]
  P --> R[body + clothing + facial_reconstruction]
  M --> R
  R --> T[texture_generation]
  T --> S[mesh_refinement]
  S --> K[skeleton_rigging<br/>Blender]
  K --> E[model_export<br/>GLB / OBJ / FBX]
  E --> V[interactive_3d_viewer]
  V --> U
```

Everything outside the two GPU services runs on this laptop. Each mesh carries a per-vertex
observed/inferred mask, based on which surfaces an input photo actually saw.

## Roadmap

| Phase | Work | Done when |
|---|---|---|
| 2 | One real PSHuman run on `amazon-6`, cleaned up and compared with the photos | Megha confirms the likeness |
| 3 | UP2You on a cloud GPU with all the Amazon photos | It beats Phase 2 on the same checks |
| 4 | Face refinement from `selfie-9`; proportions checked against the photos | Face and widths pass the checks |
| 5 | Texture clean-up, full skeleton, GLB/OBJ/FBX | Each file re-imports cleanly with its skeleton |
| 6 | Upload page, progress, viewer, side-by-side comparison | A new photo goes through without manual steps |
| 7 | Tests on real photos, limitations documented | Results published, including failures |

Phase 2 is a go/no-go gate: no web app until the model itself looks right.

## Limits to expect

- "Photorealistic" from these photos is not guaranteed. Faces are the weakest part of full-body models.
- Public demos have usage limits, can go offline, and receive whatever photo is uploaded.
- A full application needs a paid or rented GPU to serve users.
