Porting NVlabs LDR-FLIP using the Windows Blood compiler in flip-build.
Implemented YCxCz, Hunt-adjusted Lab, HyAB and feature passes. Upstream C++17 fixture mean 0.911938488.
Blood 0.0.28 check and both native LDR-FLIP tests passed. C++17 NVlabs/flip main src/cpp/FLIP.h evaluate (linear RGB, default parameters) agreed within 0.00005 at three pixels and the mean.
Isolated CLI roundtrip 3x2 PNGs gave mean 0 and RGB 0/0/4 for identity, 0.96738327 and 252/238/176 for black vs white. Missing arguments returned usage. Removed flip-build.
CPU only, fixed 67.02 pixels/degree, RGB via existing PNG decoder, no HDR or alpha scoring. Full-image floating point buffers can be expensive at high resolutions.
