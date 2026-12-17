# Turning your photos into the central 3D statue (GLB)

## Current statue: how it was made

**Update, 17 Dec 2026: body + head graft.** The carved body (below) was a stiff column with the
arms fused on, so the live statue now combines two earlier builds with `graft.py`:

- **Body (neck down):** the earlier Hunyuan3D-2 mesh (`build/megha-statue-reshaped.blend`), which
  has the real structure: separate legs and arms, defined hands, natural shoulders and hips. It is
  repainted with `paint_tex.py` from 6 Meshy views (front with the real face, 4 diagonals, back)
  instead of its old flat region colours.
- **Head:** the carved head with the chosen real face (selfie-9), texture `v9_albedo`.
- **Join:** a straight cut at 0.82 of the height, with a small overlap; the head is moved onto the
  body's neck ring. Each part keeps its own texture (two materials). Normal maps are 1K, colour 2K.
- GLB 1.13 MB. Previous live model kept as `build/megha-statue-v10-live-backup.glb`.

Known limits: the shoulder tops are slightly flat where the old head was cut away; the face is
softer from the side.

### Earlier: carved statue

`public/models/megha-statue.glb` (897 KB, 80k faces, 2K colour + normal maps) is live. It's loaded by
`src/components/scene/MeghaStatue.tsx`, and the Blender source is `assets/3d/megha-statue.blend`.
The pipeline scripts are in `assets/3d/pipeline/`, and `assets/3d/review-turnaround.jpg` shows
front, three-quarter, side and back views.

Built from scratch, without a 3D generator, from 8 turntable views of Megha's own Meshy model
(front, back, left, right and the four diagonals, as screenshots from its public viewer; the GLB
itself was not downloaded).

| Step | Tool | Result |
|---|---|---|
| Cut-out | `cutout.py` (rembg + U²-Net, MIT / Apache-2.0) | Transparent PNG of each view |
| Shape | `carve.py`: silhouette carving (visual hull) | Every view normalised by figure height and centred on the legs; voxels kept only if inside all 8 silhouettes; marching cubes + Taubin smoothing |
| Unwrap | Blender 5.3 `uv_prep.py` | Decimated to 80k faces; head and body unwrapped separately, head given 4× the texture density |
| Real face | `face_transfer.py` | Face from the front selfie (`selfie-9.jpg`) on the 2K front view, aligned on eyes and mouth; lips warmed and irises set to dark brown afterwards |
| Texture | `paint_tex.py` | Every texel painted from the view that faces it most squarely (sharp weighting, depth test, silhouette edges trimmed, each view re-aligned to the mesh silhouette). Painted from 6 views: the left and right screenshots were taken with lighting on, so they shape the mesh but are not used for colour. The front view owns everything it sees well, so the diagonals add no ghost copies. Surfaces no view sees squarely are filled from their nearest 3D neighbours. Also writes a normal map (fabric folds) from the photo shading |
| Assemble | Blender `assemble.py` | Mesh + albedo → textured `.blend` |
| Body proportions | Blender `reshape_body.py` (after `assemble.py`, before the rig) | Width at each height matched to the full-length photo `amazon-front.jpg`; depth is estimated, as there is no side photo. Edit `PROFILE` to adjust |
| Rig | `rig_export.py` | 6-bone spine chain, smooth weights, 8 s looping `Idle` |
| Optimise | gltf-transform meshopt + WebP | 3.5 MB → 897 KB |

**Known limits.** Silhouette carving can't recover concave detail: nose and lip depth, the gap
between the clasped hands and the hips. The face reads best from the front; side views of the
face and the hands are softer.

The back of the hair and body is approximate, because no camera saw it. Hair forms a hood-like
dome over the crown, which is a generator artefact.

**Improving it.** Put a clear front photo of your face, and ideally side and back photos, in
`megha-statue-assets/input/`, then re-run the steps below from `megha-statue-assets/` (with
`B=tools/blender-5.3.1-windows-x64/blender.exe`):

```bash
.venv/Scripts/python scripts/cutout.py work/crop.png work/cutout.png
# real face: landmarks = eye centres + mouth centre, in the cut-out (--ref) and the photo (--src)
.venv/Scripts/python scripts/face_transfer.py work/cutout2k.png input/selfie-9.jpg work/cutout2k_real.png --ref 1052.4,240 1115,251 1077.6,312.4 --src 687.5,205 810,217.5 730,335 --ellipse 1080,274,70,92 --keep-tone 0.8
.venv/Scripts/python scripts/generate.py tencent/Hunyuan3D-2 work/cutout.png out/hunyuan   # free quota: ~1-2 runs/day
.venv/Scripts/python scripts/fit_projection.py out/hunyuan/Hunyuan3D-2_shape.glb work/cutout.png --json work/fit.json
$B -b --factory-startup --python scripts/texture_bake.py -- out/hunyuan2/Hunyuan3D-2_shape.glb work/cutout2k_final.png build/megha-statue-textured.blend --fit work/fit2.json --faces 70000
$B -b build/megha-statue-textured.blend --python scripts/reshape_head.py -- build/megha-statue-reshaped.blend --shorten 0.3 --widen 0.22 --cheek 0.006
$B -b --factory-startup --python scripts/rig_export.py -- build/megha-statue-reshaped.blend build/megha-statue-raw.glb ../megha-portfolio/assets/3d/megha-statue.blend
npx @gltf-transform/cli@4 optimize build/megha-statue-raw.glb ../megha-portfolio/public/models/megha-statue.glb --compress meshopt --texture-compress webp --texture-size 2048 --simplify false
$B -b --factory-startup --python scripts/review_renders.py -- ../megha-portfolio/assets/3d/megha-statue.blend work/review --material --face
```

Hunyuan3D-2's `mv_image_front/back/left/right` inputs accept multi-view photos, which gives a
much better back and side than a single image.

---

The sections below are the original manual routes, which are still valid if you'd rather use a paid
generator (Rodin, Tripo or Meshy usually give better faces). The site falls back to the stylised
placeholder whenever `statue.model` is `null`.

## 0. Fastest route: your reference statue image

The statue artwork you created (maroon shirt, lavender jeans, hands clasped, on a bronze
plinth) is a good single-image input for image-to-3D tools, because it's front-facing, full
body and evenly lit.

1. **Crop it to just you.** Remove the plinth, nameplate and orbit icons: the site already
   builds those in 3D, and if you leave them in, the generator will fuse them into the model.
   Crop from the top of the hair to the soles of the shoes.
2. **Remove the background** (remove.bg, or the generator's built-in option) and save as PNG.
3. Upload it to **Hyper3D Rodin**, **Tripo** or **Meshy** → *Image to 3D*. Choose realistic / PBR
   textures and a "high" quality or detail setting. Export **GLB**.
4. Check the face in the tool's viewer. If the likeness is off, generate a few variations and
   keep the best one. Rodin and Tripo also accept extra views (side and back photos) for better accuracy.
5. Continue with steps 4–5 below (compress, then drop in `public/models/statue.glb`).

The plinth, neon rims, nameplate, icon orbit, particles and lighting stay exactly as they
are. Only the figure is swapped.

## 1. Photos to capture (for higher accuracy)

Image-to-3D tools work far better with clean, consistent input than with event photos.

| Shot | Notes |
| --- | --- |
| Front, full body | Standing straight, arms slightly away from the body, plain wall behind |
| Left and right side, full body | Same pose, same lighting |
| Back, full body | Shows the length and wave of the hair |
| Face close-ups: front, ¾ left, ¾ right | Soft even light, neutral expression or a gentle smile |

The photos you shared (at the Amazon office and on the terrace) are fine for identity reference,
but the busy backgrounds and side angles make them poor input for reconstruction.

## 2. Generate the model (choose one)

1. **Image-to-3D services** (fastest): Meshy, Tripo, Hyper3D Rodin or CSM.
   Upload the full-body front photo (some accept multiple views). Ask for a *statue / marble*
   style if the option exists. Export **GLB**.
2. **Avatar creators** (best face likeness for the effort): Avaturn or Ready Player Me
   generate a rigged full-body avatar from a selfie. Export GLB; the site applies cinematic
   lighting, and you can optionally switch the materials to marble in Blender (step 3).
3. **Professional route**: hire a 3D artist (ArtStation, Fiverr) and send this document,
   your photos and the reference statue image. Ask for a < 50k triangle GLB.

## 3. Optional: marble look and clean-up in Blender (free)

1. `File → Import → glTF 2.0`.
2. Apply a Principled BSDF: base colour `#F0EDF7`, roughness `0.3`, coat `1.0`.
   Keep the hair as a separate material, dark brown `#3A261C`, metallic `0.7`.
3. Add thin emissive strips (violet `#B98BFF`, blue `#6FD6FF`) for the illuminated details.
4. Decimate to 30–80k triangles if needed (`Modifiers → Decimate`).
5. `File → Export → glTF 2.0 (.glb)`, with Apply Modifiers and Compression (Draco) enabled.

## 4. Compress (recommended)

```bash
npx @gltf-transform/cli optimize statue.glb statue-opt.glb --compress draco --texture-compress webp
```

Aim for under ~5 MB so the site still loads quickly on phones.

## 5. Plug it in

1. Copy the file to `public/models/statue.glb`.
2. In `src/data/portfolio.ts` set:

```ts
export const statue = {
  model: "/models/statue.glb",
  height: 6,        // world units; the model is auto-scaled to this height
  rotationY: 0,     // e.g. Math.PI if the model faces away from the camera
};
```

That's all: the model is auto-centred, grounded on the plinth and lit by the statue rig.
