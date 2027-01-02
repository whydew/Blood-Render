# Lessons from a marble hall

A hall of about 13 x 23 m with ten carved columns, a polished inlaid floor and a flight of stairs. Several agents built it with this engine from one small picture (453 x 439 pixels) and finished it in Unreal: 63 placed pieces, 23.7 million faces, just under five hours. The hall itself is private, so only the lessons are here.

Met a new fault while building a place? Add a row: what you see, the cause, what to do.

## The three that cost most

1. **Ask the engine what each sample point stands on.** Colours were compared at 18 points of the picture, named by eye. Six names were wrong: "right wall" was a column, "end wall" a plaque, "soffit" the moulding beside it, and three ceiling paints were mixed up. Corrections went to the wrong things for three rounds. Put the points in a file as soon as the pieces stand, each with the name you believe:
   ```
   right_wall 435,200 is=wall_right
   floor_front 160,405 is=floor
   ```
   ```bash
   ./place.exe points scene.txt hall points.txt mark=points.png
   # 1 right_wall 435.0,200.0 column#6/column_marble  NOT wall_right: wanted 193,193,217
   ```
   It names what fills most of the 5 x 5 pixels there in **your model**, and says EDGE where other stuff comes in. Look at `points.png` too: where the picture shows blue floor and the model has white stone, the point is too close to an edge or a shape is wrong. Cure that before any light or paint.
2. **Try lamps with `mix`, not with new pictures.** Light adds up, so one film for each lamp gives every balance of them without tracing again. On the example room a mix took 0.08 s and a new picture 5.7 s, and they differ by less than 1 of 255 on average. `help` did not list the command, so a worker wrote a poorer one.
   ```bash
   # key.txt and sky.txt: copies of the scene. One uses a light file with only the lamp and `tone all sky=0,0,0`, the other one with only the sky
   ./place.exe shot key.txt room key.png w=480 film=key.film
   ./place.exe shot sky.txt room sky.png w=480 film=sky.film
   ./place.exe mix scene.txt room try1.png key.film=1.3,1.2,1.1 sky.film=0.8,0.8,1 pair=1 grid=1
   ```
   - Lamps and sky only. A new paint changes the bounced light, so the films must be shot again.
   - A material that glows by itself is in every film and would count twice. Put `gain all <stuff>!=0,0,0` into all the copies but one.
3. **Work the colours out before each round in Unreal.** `points` undoes the tone curve on the measured colour and on the wanted one: their ratio is the factor for exposure, lamp or paint. Give it the last picture, then the change you plan:
   ```bash
   ./place.exe points scene.txt hall points.txt now=round3.png
   # SHARED: half the good points want more than x 0.72, half less. That is the exposure
   ./place.exe points scene.txt hall points.txt now=round3.png light=0.70 column_marble=0.92
   # 1 floor_front .. now 233,233,234 .. expect 221,221,222, still off -3,-3,-2
   ```
   Round 3 went in on guesses and came out far too bright. Run afterwards on that picture, the command gives x 0.72 in 9 seconds; the crew settled on 0.70. Two later rounds were forecast from the picture before each and held against what Unreal drew, at all 18 points: where only paint changed, off by 0.5 of 255 on average and 3 at most. Where a lamp changed too, red and green were off by 0.8 on average and 5 at most, blue by 4.8 and 12: a changed lamp is not in the forecast unless you put it in `light=`, and that counts for every point. A paint factor is forecast as if all light from the stuff went through its colour: shine and sheen do not, so a blue cloth with sheen came out 8 darker than forecast. Glossy or dark stuff needs a second look. A forecast is not yet a match: it also says what will stay off.

## Light and colour

| What you see | Cause | What to do |
|---|---|---|
| Every round cures some colours and spoils others | Exposure, lamps and paint changed together | Exposure first, then lamps, then paint. If all points are off by one factor, it is the exposure |
| Two design reviews raised the likeness score only from 56 to 61 of 100, the Unreal rounds from 61 to 86 | Previews were tuned for final light and colour, which Unreal draws differently | Use previews for shape, place and joints. Go to Unreal once those are right |
| A white room looks flat, and shaded sides stay too light | White walls and floor light each other | Slightly greyer stone and plaster should help, as real white is not 1.0. Not proven here: it was only partly tried |
| A polished white floor hardly mirrors the columns | They are almost as bright as the wall behind them | Look to the light on the wall behind, not to more polish. Not solved here: they still show faintly. Making the stone part metal had to be undone in Unreal |
| Carved plaster looks like moulded plastic close up | Its colour picture was almost one tone, and its grain too fine to see from 2 m | A mottled colour picture and a coarser grain cured the large forms. Thin branches still look smooth |

## Shape

| What you see | Cause | What to do |
|---|---|---|
| Dark notches along the stairs, found only in Unreal | Three treads stood 23 to 57 mm above the sloping side. A side view existed and was passed | Measure where a sloping part meets stepped ones. A small picture does not show it |
| No column, wall or stair had to be moved after the first hour | Plain blocks were laid over the picture first, to within 1 or 2 pixels in most places | Keep doing this. No carving before every block's outline lies on the picture (`lines=1`) |

## Time

| What it cost | Cause | What to do |
|---|---|---|
| 22 and 25 minutes for each review set of 18 pictures | Tracing. Loading this hall takes about 5 s once its trees are cached | `looks=16` for reviews of shape: 22 s against 53 s at `looks=48`, both 640 wide. Fine carving gets speckled; the average colour moved by 1.5 levels. After a cure, shoot only the views it touches |
| A second full set before Unreal | Every view was shot again | See above. Unreal replaces the final set too |
| 36 minutes for the walking test in Unreal | 272 pushes in a large hall, planned as a few minutes | Estimate it from size and walking speed. Run it last or overnight |

## In Unreal

| What you see | Cause | What to do |
|---|---|---|
| Sandy grain where a large soft lamp is half hidden, missed for five rounds | One shadow ray for each lamp and pixel | `r.RayTracing.Shadows.SamplesPerPixel 4`. Grain on a wall fell from 3.0 to 0.8 levels, on columns by about half. Its cost in frame time was not measured alone |
| The film would have shown grain that the walk no longer had | Film and walk each had their own settings | One settings line for pictures, film and walk |
| 55 and 63 ms a frame, but 29.7 later | Another project used the same graphics card | Keep the card free before you measure speed |
| Faults the builders had stopped seeing | They had looked at the hall for hours | A fresh reviewer after the second round, not the fifth |

## On a graphics card

| What you see | Cause | What to do |
|---|---|---|
| Each look takes three times as long as it should | One program for every feature: what only hair or glass needs is carried through each ray | The features a scene has are fixed before the program is made (`has` in `card.blood`). The driver keeps one program for each mix |
| A ray costs more the more is alive around it | A card puts all of that aside for each ray | Ask lamps at the top of the loop, after the bounce is done with (`waits`). One ray call for walls and hairs. `store poison` for each empty slot (`card_link.blood`) |
| Making the program takes minutes | Unrolled loops, many ray calls | `-unroll-threshold=0` in `build.sh` |
| Sorting rays before they are shaded, one loop for all looks, skin's steps as bounces | Each sounded quicker | All three were slower in plain scenes, by 7 to 25% and more. Skin gained 5% at best |
| Light from pictures on walls is off, or the card stops with 700 | Driver 610.88 gets `max(n, 1) - 1` wrong in unsigned 64 bits | `build.sh` writes the signed kind. Found by printing what one bounce knows on both sides, not by reading code |
| 700 in hair only | The last row of a launch was not full, and its rest read past a list | Return where there is nothing to do |
| Hair is up to 10% brighter in one spot, darker in the next | Light deep in hair is gathered from few looks. Another seed on the processor does the same | Nothing. Both come within 0.02% of each other with more looks |

## Still missing in the engine

- **One lamp alone.** `shot` has no option for it, so films for `mix` need a scene and a light file for each lamp.
- **Several views in one run.** Small gain: about 5 s a picture on this hall, most of it felt in quick drafts.

## Not known

- Why the slowest twentieth of the frames took 66 ms.
- Whether reflections stay calm while walking. The film only turned on the spot.
- The hall's true size. All of it rests on a stair step taken as 16.5 cm, so it may be 10% off.
