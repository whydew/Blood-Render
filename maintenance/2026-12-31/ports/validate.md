# glTF validation
Inspected gltf.blood export layout and rigged.blood reader. Testing in isolated validate-build.
Blood 0.0.28 isolated CLI build passed validate --samples Models against Khronos glTF-Sample-Assets (main, Models/<name>/glTF, JSON and binary only). Combined CLI checks passed and temporary fixtures were removed.
NormalTangentTest 3983 vertices without tangents, NormalTangentMirrorTest 2770 with tangents, Fox 1728 vertices, 24 joints and 21 channels each for Survey, Walk and Run. Synthetic Blood sparse zero morph passed.
Exit 1 on corrupted indices, NaN/Inf float encoding (tested Inf), tangent sign, normal length, accessor bounds, truncated buffer, animation node, repeated joint and morph count. First failure only, single external buffer and optional single skin, triangle meshes, float attributes except unsigned joints, dense data plus Blood zero morphs. No GLB, texture, scene hierarchy, general extension or full schema validation.
