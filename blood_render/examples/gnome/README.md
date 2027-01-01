# One gnome in Blood Render, Blender and Bloodclay

![Front, back and face from each program](../../../assets/pr/t3-gnome-three-ways/three.jpg)

The same measures, colours, hair paths and hair count, studio light, film curve and cameras, each from nothing. `gnome.blood` makes him with Blood Render's character builder, `gnome.py` with Blender's own tools. Bloodclay is a Blender, so it runs that script unchanged.

```bash
blood_render.exe gnome OUT --look 1000
blender -b --factory-startup -P gnome.py -- OUT 128 1000 gpu      # leave out gpu for the processor
```

`OUT` has to exist. For Blender give its full path.

## Measured

Ryzen 9 7900X, RTX 4070, 2027-01-01. The quicker of two runs, each begun with the processor under 20% busy. Three pictures of 800 x 1000.

| | Blood Render | Blender 5.3.1 | Bloodclay 0.1.4 |
|---|---|---|---|
| Model | 51.7 s, with bones, weights and clips | 2.7 s, no bones | 2.4 s, no bones |
| Three pictures, processor | about 2 s | 180 s | 182 s |
| Three pictures, graphics card | not available | 50 s | 49 s |
| Triangles without hairs | 411,824, of which 169,200 are locks | 264,280 | 264,280 |
| Single hairs in the pictures | 39,600 | 39,600 | 39,600 |

- The pictures are not equal work. Blood adds up 80 lamps with shadow maps and a fixed fill light. Blender and Bloodclay follow light from surface to surface, 128 ways a pixel, and remove the grain.
- Blood's picture time is the whole run less a run with `--look 0`, and good to about half a second. Blender's times come from inside the script, without starting the program.
- Blood's model runs on one thread. At 48 to 96 cells `--surface` makes it quicker and coarser.

## What differs to the eye

- Blender and Bloodclay: softer light in the beard, cleaner belt, buckle and hems, clearer folds in the hat.
- Blood: a painted iris and crisper hairs. He can move: `trials` finds nothing that stretches more than 1 cm in its eight poses.
- Blood's faults: the belt rises at his right hip when the arm goes up, because sleeve, tunic and belt are one skin; knees come through the tunic in a squat; hair between ear and hat is too dark.
