# One gnome in Blood Render, Blender and Bloodclay

![Front, back and face from each program](../../../assets/pr/t3-gnome-three-ways/three.jpg)

The same measures, colours, hair paths and hair count, studio light, film curve and cameras, each from nothing. `gnome.blood` makes him with Blood Render's character builder, `gnome.py` with Blender's own tools. Bloodclay is a Blender, so it runs that script unchanged.

```bash
blood_render.exe gnome OUT --look 1000
blender -b --factory-startup -P gnome.py -- OUT 128 1000 gpu      # leave out gpu for the processor
```

`OUT` has to exist. For Blender give its full path.

## Measured

Ryzen 9 7900X, RTX 4070, Windows 11, 2027-01-01. Three pictures of 800 x 1000. Blood Render always runs on the processor.

| | Blood Render | Blender 5.3.1 | Bloodclay 0.1.4 |
|---|---|---|---|
| Model | 1.7 s, with bones, weights and clips | 2.7 s, no bones | 2.4 s, no bones |
| Three pictures | 3.1 s | 50 s (graphics card, 128 samples) | 49 s (graphics card, 128 samples) |
| Model and pictures | **4.8 s** | 53 s | 51 s |
| Triangles without hairs | 411,824, of which 169,200 are locks | 264,280 | 264,280 |
| Single hairs in the pictures | 39,600 | 39,600 | 39,600 |

### The same gnome in both

`same.py` loads the very figure Blood Render photographed, point for point and hair for hair, so that only the light is worked out differently.

![Blood Render before and now, Bloodclay at 16 and 128 samples](../../../assets/pr/t3-ten-times-bloodclay/same_gnome.jpg)

```bash
blood_render.exe gnome OUT --posed 1
blender -b --factory-startup -P same.py -- OUT/gnome_posed.bin OUT2 128 1000 gpu      # leave out gpu for the processor
```

| Bloodclay 0.1.4, noise removed | Three pictures, graphics card | Three pictures, processor | The beard |
|---|---|---|---|
| 1 sample | 5.2 s | 5.5 s | smeared |
| 4 samples | 7.3 s | 9.8 s | smeared |
| 16 samples | 11.1 s | 26.8 s | single hairs, soft |
| 32 samples | 16.3 s | not measured | not compared by eye |
| 128 samples | 49 s | 182 s (on gnome.py's figure) | crisp |
| Blood Render | not available | **3.1 s** | crisp |

- So Blood Render's pictures come 16 times sooner than at 128 samples on the graphics card and 9 times sooner than at 16 on the processor, but only 3.6 times sooner than at 16 on the graphics card.
- Times are of the pictures alone, from inside the script. Starting Bloodclay and loading the figure took another 3 to 5 s.
- Against 512 samples the light of Blood Render is 7.8 of 255 off on average, nearly all of it in the beard. Bloodclay's own is 0.7 off at 16 samples, and 2.0 at one.
- What changed: modelling runs on all threads and passes over parts that are too far off to matter (51.6 s before). Light thrown between skin, cloth and hair is worked out on the points of the figure (`bounce.blood`) in place of a fixed fill light.

## What differs to the eye

- Blender and Bloodclay: a slightly darker, greyer beard with more depth, smoother shine on the sides of the boots, clearer folds in the hat.
- Blood: a painted iris and crisper hairs. He can move: `trials` finds nothing that stretches more than 1 cm in its eight poses.
- Blood's faults: the belt rises at his right hip when the arm goes up, because sleeve, tunic and belt are one skin; knees come through the tunic in a squat.
