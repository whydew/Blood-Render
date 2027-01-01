# MARTINI and FastNoiseLite in Place

Checking the source methods and isolating a Blood test build.
Implemented 257-square MARTINI tiles with shared midpoint error propagation and fixed edge samples for non-flat terrain. BasicGrid and cellular F1 use the Place hash, so values differ from the upstream vector table.
Two native tests passed, covering a two-triangle flat tile, sampled ridge error and mixed-detail seam heights, normals and tints. Requires equal tile widths, amplitude and seed.
