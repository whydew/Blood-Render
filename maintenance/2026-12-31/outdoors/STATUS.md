# Outdoor and organic integrations

Follow-up animation research in blood_render/PORTS.md covers seven source projects and glTF end-frame and morph-track limitations. No runtime edits in this pass.

Parallel ownership of sky, animals, terrain, trees and hulls. Integration covers metal packing, EXR, CLI, docs, scenes and combined verification.

Two delegated jobs hit quota. Integrated trees and hulls locally and resumed daylight, terrain and fox work with Astra.

Windows Blood 0.0.28, native verdict cache disabled. Renderer 69/69 and Place 47/47 passed. Built both CLIs and parsed schema.

Verified packed GLB pixels from a shared colour and roughness input. Red 64 and 192 became green 64 and 192 with blue 255, original RGB bytes unchanged.

OpenEXR on t3os-old-pc read the 2 by 2 float fixture exactly, including -0.5 and 4. Garden direct EXR and film conversion were byte-identical.

Rendered both garden views and the Walk comparison. Validated the 48-cell fox after a CLI correction round trip. Synthetic weights recovered held-out frame 12 using frames 0 and 8. No production corrections or external pose dataset used.

Retained ignored generated examples in skills/place/example/out for local inspection including garden.exr, the daylight scene export, hulls and smooth fox. Removed isolated builds and temporary fixtures. Unreal editor import remains unverified.

Verified Poly Haven walnut on the Place cabinet at a one-metre repeat. The local skills/place/example/out/walnut.glb embeds three images and the PR includes the comparison. Removed scratch build and source maps.
