# Place against Cycles

Three scenes that Place and Blender's Cycles draw alike, so that time can be compared. Cycles is also the renderer of [Bloodclay](https://github.com/Steve524/bloodclay), a Blender with parts of its math in Blood.

## Result

Ryzen 9 7900X, 24 threads, Windows 11, 2027-01-01. Bloodclay 0.1.4 against Place at `c0d71fc`, 640 x 480, each time as a new program from start to saved picture, middle of five runs.

| Time until the picture is as clean as Cycles with 64 samples | Place | Cycles | Quicker |
|---|---|---|---|
| `box`: matte room, one lamp, 84 triangles | **1.9 s** | 2.9 s | Place, 1.5 times |
| `metal`: five metal balls under a sky | 3.2 s | **2.7 s** | Cycles, 1.2 times |
| `car`: 6.8 million triangles in plain grey | 6.8 s | **3.6 s** | Cycles, 1.9 times |

Where that comes from:

| | `box` Place / Cycles | `metal` Place / Cycles | `car` Place / Cycles |
|---|---|---|---|
| Start and load | 0.1 / 0.9 s | 0.1 / 1.0 s | 2.7 / 2.4 s |
| One sample for every pixel | 22 / 32 ms | 25 / 26 ms | 26 / 19 ms |
| Samples for the same noise | 83 / 64 | 125 / 64 | 157 / 64 |
| Drawing alone | 1.8 / 2.0 s | 3.1 / 1.7 s | 4.1 / 1.2 s |
| Most memory, 64 samples | 40 / 412 MB | 73 / 819 MB | 1.0 / 2.3 GB |

- **Place starts at once and needs less than half the memory.** Its samples cost about as much as those of Cycles, and less in the box.
- **Place needs 1.3 to 2.5 times as many samples for the same noise.** That is its largest loss, before the speed of a ray.
- Start and a sample come from a line through the times at 16 and 256 samples. The goal is the noise of Cycles at 64 samples; Place's count for it is read between its own measured counts.

Three whole runs each with 256 samples, middle one. These have equal samples, not equal noise:

| | `box` | `metal` | `car` |
|---|---|---|---|
| Place, sorted triangles kept from an earlier run | 5.8 s | 6.4 s | 7.8 s |
| Place built with `BLOOD_CPU=native`, also kept | 5.5 s | 6.1 s | 7.3 s |
| Bloodclay | 9.8 s | 7.6 s | 7.3 s |
| Blender 5.3.1 | 8.4 s | 7.0 s | 6.6 s |
| Bloodclay on an RTX 4070 (OptiX) | 2.1 s | 1.7 s | 3.0 s |

Bloodclay was no quicker than Blender here. Place has no way to draw on a graphics card.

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

Put a scene's name at the end of `truth` or `run` for that one alone. `24` is for Cycles; Place takes all threads, or `BLOOD_THREADS`.
