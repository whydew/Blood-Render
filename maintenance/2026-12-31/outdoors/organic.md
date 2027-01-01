# Organic fox
Read lessons and mapped fox rig, Surface Nets and Dem Bones references. Using an isolated compiler copy under organic-build.
Extracted the fox torso, upper legs and neck with Surface Nets. Coarse cells at limb joins exposed four faces on one edge, resolved by removing the shallower inside sample on checkerboard faces. Verified unique paired edges, outward volume and blended joints at 24 and 48 cells.
Blood 0.0.28 passed five targeted native tests. Fox exports at 24, 48 and 96 validated and sampled Walk at 0.25s. Default coat at 48 produced 24,148 triangles, cards produced 17,548.
Weights use distance priors. fit_bone_pair solves the constrained fixed-transform two-bone step with matching observations (synthetic test only). No fitted sequence, skeleton estimation, or arbitrary-species fusion.
