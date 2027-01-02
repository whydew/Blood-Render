# Place against Cycles

Three scenes that Place and Blender's Cycles draw alike, so that time can be compared. Cycles is also the renderer of [Bloodclay](https://github.com/Steve524/bloodclay), a Blender with parts of its math in Blood.

## Result

On the processor: Ryzen 9 7900X, 24 threads, Windows 11, measured 2027-01-01. Bloodclay 0.1.4 against Place with rays that ask eight things at once (`engine/wide.blood`), 640 x 480, each time as a new program from start to saved picture, middle of three runs.

| Time until the picture is as clean as Cycles with 64 samples | Place | Cycles | Quicker |
|---|---|---|---|
| `box`: matte room, one lamp, 84 triangles | **0.8 s** | 2.8 s | Place, 3.4 times |
| `metal`: five metal balls under a sky | **0.8 s** | 2.9 s | Place, 3.7 times |
| `car`: 6.8 million triangles in plain grey | **2.9 s** | 3.7 s | Place, 1.2 times |

Both on the graphics card, an RTX 4070 with driver 610.88, same day, middle of five runs:

| Time until the picture is as clean as Cycles with 64 samples | Place | Bloodclay (OptiX) | Quicker |
|---|---|---|---|
| `box` | **0.5 s** | 1.3 s | Place, 2.4 times |
| `metal` | **0.5 s** | 1.2 s | Place, 2.5 times |
| `car` | **0.9 s** | 2.0 s | Place, 2.1 times |

| On the card | `box` Place / Bloodclay | `metal` Place / Bloodclay | `car` Place / Bloodclay |
|---|---|---|---|
| Start and load | 0.3 / 1.1 s | 0.3 / 1.1 s | 0.7 / 1.9 s |
| One sample for every pixel | 3.4 / 3.0 ms | 3.0 / 1.8 ms | 4.4 / 1.7 ms |
| Samples for the same noise | 52 / 64 | 54 / 64 | 51 / 64 |
| Whole run, 16 samples | 0.40 / 1.13 s | 0.37 / 1.14 s | 0.78 / 1.89 s |
| Whole run, 64 samples | 0.55 / 1.17 s | 0.53 / 1.20 s | 1.04 / 1.97 s |
| Whole run, 256 samples | 1.21 / 1.85 s | 1.08 / 1.56 s | 1.83 / 2.30 s |

- **The lead is in starting and loading.** Bloodclay draws a single sample quicker. By these lines it would overtake at about 700 of its samples in `car` and 1100 in `metal`. That is worked out, not measured.
- The very first picture of a kind takes 2 to 10 s more in Place, once, while the driver makes its program. It is not in these times, and neither is the same step in Bloodclay.
- Place drew the same light as Cycles on the card too: 0.01% apart over the picture, no field by more than 1.8% at 256 samples.

Where the times on the processor come from:

| | `box` Place / Cycles | `metal` Place / Cycles | `car` Place / Cycles |
|---|---|---|---|
| Start and load | 0.1 / 0.8 s | 0.1 / 1.4 s | 2.4 / 2.5 s |
| One sample for every pixel | 15 / 32 ms | 12 / 24 ms | 11 / 18 ms |
| Samples for the same noise | 52 / 64 | 54 / 64 | 49 / 64 |
| Drawing alone | 0.8 / 2.0 s | 0.7 / 1.5 s | 0.5 / 1.1 s |
| Most memory, 64 samples, at `c0d71fc` | 40 / 412 MB | 73 / 819 MB | 1.0 / 2.3 GB |

- **Place draws a sample about twice as quickly and needs a fifth fewer of them.** With many triangles most of the time goes into loading and sorting them, which is what is left to gain. Place now takes 1.1 GB for `car`.
- Start and a sample come from a line through the times at 16 and 256 samples. The goal is the noise of Cycles at 64 samples; Place's count for it is read between its own measured counts.
- Before this (`e3bb558`), against the same Cycles: 1.6, 1.6 and 3.8 s.

Place before its better sampling (`c0d71fc`, same day and PC), against its own clean picture each time:

| | `box` | `metal` | `car` |
|---|---|---|---|
| Noise at 64 samples, before / after | 6.51 / 5.00% | 8.02 / 5.11% | 1.92 / 1.01% |
| Samples for the noise of Cycles at 64 | 83 / 52 | 125 / 54 | 157 / 49 |
| Time to it | 1.9 / 1.6 s | 3.2 / 1.6 s | 6.8 / 3.8 s |

What did it, and what did not:

- **Paths end later and more gently**: from the fourth bounce in place of the third, and by the root of the light they still carry. Helps everywhere. A sample costs more for it, most in the box.
- **Ways to a sky map are spread evenly** like those to lamps. Helps `metal`.
- **A stuff that mirrors nothing (`spec=0`, no metal) no longer sends 1 look in 10 to find a mirror image.** Helps `box` and `car`, not stuffs with shine.
- Left out because they cost the time they saved: drawing a lamp evenly as seen from the spot (Urena 2013), and weighing 4 or 8 ways to a sky map before one is followed (Talbot 2005). Even draws past the fourth bounce changed nothing.

Three whole runs each with 256 samples, middle one. These have equal samples, not equal noise. All before Place asked eight things at once. The two rows of Place are new, the others were measured earlier the same day:

| | `box` | `metal` | `car` |
|---|---|---|---|
| Place, sorted triangles kept from an earlier run | 7.2 s | 7.1 s | 8.2 s |
| Place built with `BLOOD_CPU=native`, also kept | 7.0 s | 6.9 s | 7.8 s |
| Bloodclay | 9.8 s | 7.6 s | 7.3 s |
| Blender 5.3.1 | 8.4 s | 7.0 s | 6.6 s |
| Bloodclay on an RTX 4070 (OptiX) | 2.1 s | 1.7 s | 3.0 s |

Bloodclay was no quicker than Blender here. Place had no way to draw on a graphics card then; see above.

## Why it is fair

- **The same picture.** With 4096 samples the light of the whole picture differs by 0.01% at most, and no field of 16 x 16 pixels by more than 1.1%. `truth` prints this and writes a sheet: Place, Cycles, and the difference.
- **The same scene.** Cycles reads Place's own triangles, normals, lens, lamp and sky. `spec=0` leaves plain Lambert and plain GGX in Place, which Cycles has too.
- **The same work.** 32 bounces, no denoising, no early stop, no limit on bright samples, 24 threads, in both.
- **The same goal.** Time to the same noise, not to the same count. Noise is the root mean square error against each one's own clean picture, as a share of the light, without the worst pixel in a thousand. With that pixel the order is the same.
- **No head start.** `.trees`, where Place keeps sorted triangles, is emptied before each timed run, because Cycles sorts them every time. The two take turns at going first.

What it does not say:

- Starting Blender takes about 0.9 s of its time. In an open Blender that is gone.
- The sky of `metal` has a large, soft sun. A small one throws sparks off the metal onto the floor that neither finds reliably, so there is no clean picture to measure against.
- No glass, textures, hair, skin or denoising.

## Run it

From `skills/place`, with Blood and clang on PATH and nothing else running. Give full paths without spaces. `truth` took about 12 minutes here and `run` about 7.

```bash
W=C:/bench; B=C:/bloodclay/blender/blender.exe; mkdir -p $W/v
bash build.sh
bash build.sh vehicle/vehicle.blood $W/v name=car slider=0.4
bash build.sh bench/bench.blood make $W $W/v/car.pm     # leave the car out to skip that scene
bench/.build/bench.exe truth $W $B 24 4096              # first: do they show the same?
bench/.build/bench.exe run $W $B 24 5                   # then: how long do they take?
```

`24,gpu` in place of `24` lets both draw on the graphics card. Put a scene's name at the end of `truth` or `run` for that one alone. `24` is for Cycles; Place takes all threads, or `BLOOD_THREADS`.
