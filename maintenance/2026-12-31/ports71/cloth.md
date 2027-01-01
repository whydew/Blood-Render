# Cloth package

The takeover corrected the descending sleeve-cap sampler, kept its cuff width fixed as the cap fitted the armhole, and fixed winding and crossing fixtures in the inherited tests. The `person` command now drafts and drapes a tee or skirt from the same mesh it renders. Place settles scene pieces on a Z=0 floor and against one another using component hulls.

| Upstream | Commit | Blood files | Status | Scope and omissions |
|---|---|---|---|---|
| AnkaChan/Gaia | `c229692` | `blood_render/drape.blood` | Partial | Vertex block descent, StVK membrane, bending, layer forces and friction. CPU spatial bins and a nearest-surface body approximation. GPU solver omitted. |
| ipc-sim/ipc-toolkit | `f23d97b` | `blood_render/drape.blood` | Partial | Per-vertex displacement bounds from primitive gaps, with refresh when over 1% of vertices reach the bounds. Full IPC barriers and swept body collision omitted. |
| freesewing/freesewing | `8a8de5a2` | `blood_render/draft.blood`, `blood_render/sewing.blood` | Partial | Brian and Teagan armhole and sleeve construction, Sandy half-circle skirt, and measurement-driven panels through the existing sewing path. FreeSewing options, hem allowances, and waistband overlap omitted. |
| savant117/avbd-demo3d | `7701bd427d55ca5d03ea1fdf331912ded9169f4b` | `skills/place/engine/settle.blood` | Partial | Fixed substeps and projected contact multipliers. The shared solver uses Box3D-style scalar impulse rows. AVBD's coupled primal Hessian and adaptive penalties were left out. |
| erincatto/box3d | `804557eb957ae77454c33f09b34a23bd4ffb0708` | `skills/place/engine/settle.blood`, `skills/place/engine/settle_cli.blood` | Partial | Warm-started effective-mass impulses, a Coulomb friction disk, and five hinge constraints. Place uses SAT and support-point contacts. CCD, sleeping, motor drives, and limits were left out. |

## Commands

```powershell
.\blood_render.exe person anny/src/anny/data/mpfb2 --gender 1 --wear tee --wear skirt --out outfit.png
.\place.exe settle pile.txt settled.txt seconds=5 friction=0.65
.\place.exe shot settled.txt pile pile.png looks=64
```

Run Place from the working directory for the scene's piece paths. `pile.txt` is an ordinary Place scene containing a `view pile` and one or more `piece` lines. Piece indices start at 1 in expanded scene order. `fixed=1,2` holds pieces in place. `hinge=1,2:0,0,1:0,1,0` joins pieces 1 and 2 at world position (0,0,1), allowing rotation around world Y. Hinge pairs skip mutual collision. The output expands scene includes and retains view, lamp, tone and gain lines.

A standalone drop example:

```powershell
.\place.exe kit panel panel.pm 0.3,0.3,0.3
'piece panel.pm at=0,0,1' | Set-Content -Encoding ASCII drop.txt
.\place.exe settle drop.txt dropped.txt seconds=2
```

## Verification

- Windows Blood 0.0.28 with `BLOOD_JOBS=2` passed `blood check --all-errors` in both packages and the full uncached native suites (Blood Render 87/87, Place 70/70). Both CLI builds passed.

- Cloth tests cover tensile stretch, beam and catenary sag, fold crossings with a positive crossing control, and bending in several directions. Pattern tests check measurements at three scales and drape both garments on a synthetic torso.
- Place tests cover a ten-box stack, the friction threshold on a slope, energy during a drop, hinge anchor drift, and a CLI round trip with a scene include, a fixed piece, and nonuniform scale.
- Schema discovery and both CLI smoke tests passed. Repeating the outfit render and the five-second pile yielded byte-identical PNG and scene files.
- The worn outfit used CC0 MakeHuman shapes via Anny at `8f35dc2df1c4062fd2fae86734f9705de50c0c2b`. The rigid render compares the same nine pieces before and after five seconds. Both JPEGs are in `assets/pr/t3/port-71-repos/`.

## Limits

- The cloth step bounds concern self-contact from a crossing-free start. The body contact approximation depends on mesh winding and fit. Very close arms or extreme measurements can produce overlapping starting panels. The rendered outfit shows some unevenness around the underarms and layered waist.
- Hulls approximate connected concave pieces, and inertia uses a bounding box. Speculative contacts have a finite range, so fast objects and thin colliders can tunnel. Support-point contacts can drift on narrow or highly oblique contacts. The energy check covers one drop and allows a small tolerance for penetration correction.
