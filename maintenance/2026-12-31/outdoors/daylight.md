# Daylight

Reviewing sky miss, glass and path sampling for an opt-in two-source daylight model.

Opt-in view sun=x,y,z enables directional Preetham xyY, with turbidity 2..10 (3), sunlight red-channel beam strength (4), skylight zenith luminance (0.45). Direct disk sampling and bounce hits share power weights, and glass reflections retain disk visibility. Warm beam tint is approximate and below-horizon rays see black.

Native isolated Place suite passed 40/40 including a projected bar shadow rotation, zenith normalization, complementary weights and disabled defaults. Removed isolated build.
