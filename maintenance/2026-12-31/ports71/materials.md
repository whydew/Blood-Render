# Materials

Started from the saved MaterialX evaluator at `29976f8` and the uncommitted pattern, synthesis and dispersion changes. Fixed test ownership, validated texture growth dimensions and exposed the commands and glass setting in the renderer schema.

| Upstream | Blood file in `skills/place/engine` | Status | Scope and limits |
|---|---|---|---|
| AcademySoftwareFoundation/MaterialX @ `174e43a` | `materialx.blood`, `pbr.blood` | Partial | Evaluates Matter Library OpenPBR graph nodes and bakes colour, roughness, tangent normals and metalness. Unsupported active nodes and inputs report their names. General MaterialX graphs, custom node implementations, displacement and subsurface are outside this subset. |
| EmbarkStudios/texture-synthesis @ `22825ec` | `grow.blood` | Partial | Seeded neighbourhood matching generates one toroidal source mapping for all material maps. Supports a single example and may take longer at large sizes. Guides, inpainting, style transfer and multiple examples are omitted. |
| tuxalin/procedural-tileable-shaders @ `3b86795` | `pattern.blood` | Partial | Wrapped cells, warped cracks and rounded weave produce colour, normals and roughness. The remaining shader families are omitted. |
| stegu/webgl-noise @ `22434e0` | `pattern.blood` | Partial | Periodic 2D simplex noise with analytical slopes and Place's hash. Other dimensions and variants are omitted. |
| mitsuba-renderer/rgb2spec @ `721145d` | `spectral.blood`, `light.blood`, `openpbr.blood` | Partial | Fits linear sRGB transmission to spectra under D65 and uses one sampled wavelength per path through dispersive solid glass. Other colour spaces, precomputed tables and fully spectral lighting are omitted. |

## Commands exercised

Run with the input pieces and MaterialX files in the current directory. Keep the original Matter Library folder hierarchy so its relative texture paths resolve.

```text
place kit cabinet cabinet.pm 0.84,0.42,0.84
place kit bench bench.pm 1.2,0.45,0.46
place pbr cabinet.pm walnut wood.pm BlackWalnut_Natural_Clean_Base_s01_v01.mtlx size=512 overlay1_density=0.5 tile=0.55,0.55
place pbr wood.pm brass cabinet-mapped.pm Bronze_Aged_Clean_Base_s01_v01.mtlx size=512 overlay1_density=0.8 overlay2_density=0.5 overlay3_density=0.7 tile=0.035,0.035
place pbr bench.pm velvet bench-mapped.pm Leather_Brown_Clean_Base_s001_v01.mtlx size=512 base_color_tint=1,0.7,0.65 roughness_bias=0.125 tile=0.11,0.11
place pattern weave weave count=8 tile=0.2 size=64 seed=7
place pbr bench.pm velvet weave.pm weave_Color.png tile=0.2,0.2
place grow weave.pm velvet weave-grown.pm size=96,80 seed=7
place surface cabinet.pm brass dispersion.pm clear=1 metal=0 rough=0 ior=1.6 abbe=30
place look cabinet-mapped.pm cabinet-mapped.png w=480 looks=32 sides=3q
```

The `surface` example verifies the option writes to the piece. The controlled glass render test uses a closed sphere. The default grow size doubles each source dimension. Use a smaller explicit size to bound work.

## Verification

- Blood 0.0.28 on Windows with `BLOOD_JOBS=2`. Place type check and build passed. The full native suite ran with verdict caching disabled and passed all 84 tests. Blood Render built and its JSON schema parsed with `pattern`, `grow`, and `abbe=30` present.

- Matter Library at `d17bc3d0259dfe444f66b2188ec2d262e12766ac` with actual LFS textures. Leather with `base_color_tint=0.5,1,0.5` saved linear RGB `0.08,0.07,0.015`, the componentwise product of that tint and `0.16,0.07,0.03`. With `roughness_bias=0.125` at 1024 pixels, source texel (128,256) changed from 154 to 186, matching round(154 + 0.125 × 255). Clean bronze used scalar metalness 1. The worn bake had a varying linear metalness map of about 0.49–0.90. A misspelled graph input was rejected by name.
- Native tests exercise hand-calculated graph layers, map inputs and unknown-node rejection, periodic height and finite-difference slopes, texture synthesis across odd dimensions and seams, deterministic correspondence across maps, and RGB recovery over 125 colours. Glass tests check BK7 refractive indices, white and tinted transport, and a fringe at a light boundary.
- Opened the [cabinet and bench comparison](../../../assets/pr/t3/port-71-repos/materials.jpg) with original materials left and walnut, bronze and leather right. Bronze wear is subtle at furniture scale. The [woven bench](../../../assets/pr/t3/port-71-repos/materials-weave.jpg) uses the procedural maps after growth from 64 × 64 to 96 × 80. The tile changed from 0.2 × 0.2 m to 0.3 × 0.25 m to preserve texel scale. Both renders use stock kit geometry without geometry reference images.
