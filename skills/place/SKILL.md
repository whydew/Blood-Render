---
name: place
description: Blood Renderer. Build a room, a place or a prop in Blood, put our people and animals in it, and hold it against a photograph, without Blender or Unreal. Path-traced pictures, shapes from code, hung cloth, cut gemstones, outlines and colour numbers over the photograph, pixels to metres, clash check between pieces, export to glb and Unreal. Use when asked to model, light, render or check a room, furniture, jewellery or a scene made of several pieces. For people, use blood_render.
---

# Blood Renderer (`place`)

The one renderer for finished pictures here: rooms, props, people and animals. A place is a scene file plus pieces. Each piece is a small Blood program that writes a `.pm` file. `place.exe` renders them, compares them with the photograph and finds where they run into each other.

## Build and try it

Needs Blood 0.0.28 and clang on PATH; checked on Windows only. Run everything from this folder.

```bash
bash build.sh                                         # the tool: place.exe, and place.ptx for a graphics card
mkdir -p example/out && bash build.sh example/corner.blood example/out   # the example's pieces
./place.exe shot example/scene.txt room example/out/r1.png looks=48 clean=1 lines=1 grid=1
./place.exe metres example/scene.txt room 300,400 360,400 z=0
./place.exe clash example/scene.txt example/out/clash
```

Several views of a scene in one go: `shot scene.txt front,side out/%.png`. What they show is loaded once, and % is the view's name.

`example/photo.png` is itself a render of a slightly different room, made with `corner.blood`'s second word. Two faults are planted in ours: a stool 5 cm too narrow with too dark a seat. `shot` shows both, and `clash` finds the stool's legs in the floor.

**Graphics card.** `shot` draws on an Nvidia RTX card by itself and says so at the end of its first line. Needs a driver with OptiX 8.1 or later and `place.ptx` beside `place.exe`; without them the processor draws the same picture. `card=0` asks for the processor. The first picture with a new mix of hair, skin, glass, sun or soft edges takes 2 to 10 s longer, while the driver makes its program; it keeps it. `look` still uses the processor.

`./place.exe help` lists all commands. `BLOOD_THREADS=6` leaves cores free.

## Steps

1. **Camera.** Use `solve` with two line pairs and a known span for a centred two-point perspective view. Check `pixels` of withheld corners before modelling. The [shared scene guide](../../blood_render/SCENES.md) also covers `kit`, `boolean`, `collision` and staging posed animals and people with `stage`.
2. **Scene.** One `piece` line for each piece, also those not made yet: missing ones are named and left out. Lamps and `tone` go in a file of their own, joined with `use light.txt`. All words: top of [engine/scene.blood](engine/scene.blood).
3. **Measure, don't guess.** `metres scene.txt <view> 232,403 312,352 z=0.02 own=<piece>` turns pixels of the photograph into metres in that piece's own axes, on a plane you know. Without a plane it says what of the model stands there.
4. **Shapes.** Start from [engine/demo.blood](engine/demo.blood) or the example. The first line is `namespace place.<file name>`, and kit names want `place.` in front. Read the `pub fn` lines of `shape.blood`, `relief.blood` and `vec.blood`. Build and run: `bash build.sh my_piece.blood <its arguments>`. See one piece alone: `look my.pm out.png`.
5. **Cloth.** `net_points` for the flat cut, `hang` with the points that are held, `sheet` for thickness and hem. Stretched cloth: `slack` 0. It lies on nothing: no collision.
6. **Compare.** `shot ... pair=1 lines=1 grid=1`, always at the same `w=` and with a new file name for each draft.
   - `lines=1`: our outlines on the photograph, green round a piece, yellow between its materials.
   - `LIGHT` or `SHADOWS`: cure the light before any material.
   - `MATERIAL`: that colour, unless the photograph has a shadow there that ours lacks.
   - `WORSE: was 3.0 in r5.png`: an earlier draft had this better.
7. **Clash.** Reports what stands in, hides in, flickers with, floats beside or is missing next to what. Write meant overlaps into `accepted.txt` in the clash folder: `a | b | reason`, `a | FLOATING | reason`, or `a | b | touch` where two must meet.
8. **Finals.** `looks=256` or more. `glb` and `unreal` export. `blood_render.exe import <folder of unreal> --project X.uproject` brings the room into an Unreal project and checks it.

The numbers find faults, they do not judge. A contrast change once cut a chair's error from 14.9 to 3.7 and made the picture hazier. Look before you keep it.

With several builders: one owner for each piece and one for the light. Hand in with `share`, which refuses broken parts and another owner's piece, and checks the new piece for clashes.

## People, animals, hair and skin

`blood_render.exe studio|gnome|fauna ... --place` writes a figure and prints its `piece` and `hair` lines: [a figure in a room](../../blood_render/README.md#a-figure-in-a-room).

- **Hair:** `hair beard.hair at= turn= size= [tint=1,1,1 wide=1 rough=0.3 round=0.3]`. Any `.hair` file of single hairs. Pale hair costs the most.
- **Skin, wax, marble, fruit:** `place surface in.pm skin out.pm under=1 under_far=.0037,.0014,.0007`. The mesh has to be closed where light should not leak.
- **Cut out:** `paper=r,g,b` on a `view` lays everything on paper of that colour. Use it instead of a very bright `back=`, which eats single hairs.

## Cut stones

[engine/gems.blood](engine/gems.blood) cuts stones from facets, and the renderer bends and mirrors light inside them. See them: [example/stones.blood](example/stones.blood).

```bash
bash build.sh example/stones.blood example/out/stones.pm example/out/viewer.pm
./place.exe shot example/stones.txt stones example/out/stones.png looks=128
```

1. **Stuff:** `p.stuff(gem("ruby", .ruby, 0.006))`. The last number is how thick this stone is, in metres: it keeps a 2 mm and a 20 mm ruby equally red. Give each size its own stuff. Kinds: diamond, sapphire, ruby, emerald, amethyst, garnet, topaz, aquamarine, citrine, crystal.
2. **Cut:** `brilliant(a, b, mat)` is round, or oval when `a` and `b` differ; `step_cut` is the emerald cut. `a` and `b` are half widths. Another cut: list its planes with `facet(turn, lean, point)` and hand them to `ground`.
3. **Setting:** `set_brilliant` and `set_step` stand the stone in a collet. `solid.seat(stone, at, out, up)` puts it on a curved surface.
4. **Light:** a stone shows its cut only in broad light. Use a light tent, as in the example: a bright `sky` all round, a black card behind the lens, and one or two small lamps for sparks. The dark of the card draws the facets: eight arrows in a round brilliant, nested steps in a step cut. A few lamps in a dark room give random glints and no cut.
5. **Aim:** turn the table to the lens first (`seat` with `out` towards it) and check that the pattern is even. Only then tip the stone. A wider card gives more black, no card gives flat grey.
6. **Too dark or see-through:** quartz and glass (index under 1.6) bend less and leak: make the stone about a tenth deeper with `Put` `size`. Facets of your own under the girdle need about 40 to 43 degrees at the bottom. If only the colour is too dark, raise `deep` in `gem`.

A stone is ordinary solid glass, the `open` of its stuff: `Open { clear: 1.0, ior, clear_color, clear_depth, abbe }` in [engine/openpbr.blood](engine/openpbr.blood), for any closed shape (water 1.33, glass 1.5). `glass` is for thin panes. The stone must be closed, with its faces outward; don't let it share a face with another stone.

Fire, the colours a stone splits light into, comes from `abbe`, which `gem` sets to 33. It shows best from a small lamp, and needs more `looks` than the rest.

Not there: stars and silk inside a stone, frosted stones. In glb and Unreal a stone is still a thin tinted pane.

## Cars

[vehicle/vehicle.blood](vehicle/vehicle.blood) makes a whole car in two to three seconds: from one slider, 0 a wedge supercar to 1 an off-road SUV, by body, or made up from a seed.

```bash
bash build.sh vehicle/vehicle.blood vehicle/out name=car slider=0.4
./place.exe shot vehicle/out/studio.txt front vehicle/out/front.png looks=128 clean=1      # also: rear, side, top
vehicle/.build/vehicle.exe batch vehicle/out/many count=24 across=6 around=<x.hdr> road=<path>/asphalt_02     # 24 different cars on one sheet.png, about a minute
```

- `type=` supercar, coupe, sedan, wagon, hatch, crossover, offroad. More bodies: pickup, convertible, van, muscle, city. `mix=sedan,offroad,0.3` goes between any two.
- `seed=7` makes one up: body, proportions, front, lamps, wheels, paint, seats, extras. With `type=` or any setting it keeps to that. Seeds in a row differ in body and colour.
- `batch` is the way to choose: look at `sheet.png`, then build the one you like in full with `preset=<folder>/car<seed>.txt`. It writes no car meshes. `at=rear`, `side` or `top`, `w=`, `looks=`, `seed=<first>`; settings given count for every car.
- `nose=` is the shape of the front end: wedge, bullet, shark, slab, wings, prow, soft. `front=` is the lamps and grille on it: executive, sport, track, electric, rugged, classic, retro, pixel, shield, smile, split, tower.
- Seen from above: `nose_bow nose_point nose_narrow front_narrow pinch tail_bow tail_narrow`. From the side: `nose_lean nose_peak nose_fall fold_z cowl_u header_u belt_rear deck_z`.
- Designs by number, all in `list` and explained beside `rows` in the file: `grille_mesh grille_form intake_form lamp_kind tail_kind wheel_style` (0 to 8), `finish two_tone stripe` with `red2 green2 blue2`, `seat_tone rim_tone brake_tone`.
- Bolted on: `spoiler bonnet_scoop roof_load guard ladder flaps hoops cover step`, from [vehicle/extras.blood](vehicle/extras.blood). What does not fit a body is left off without a word.
- A new body: one line in `body_of`, an existing type with some settings changed.
- Any setting by name: `wheelbase=3.1 lamp_h=0.04 red=20`. `vehicle/.build/vehicle.exe list` shows all with their numbers.
- Settings are saved in `<name>.txt`; load them with `preset=<file>`. Order: type, mix or slider, then seed, preset, nose, front, single settings; the later wins.
- **Light it with a real place.** `around=<x.hdr> turn=<degrees> road=<path>/asphalt_02` puts the car on asphalt under a photographed sky; without them it stands in a plain studio, which hides the shape. Free (CC0) `.hdr` skies and road pictures: polyhaven.com. `driving_school` and `learner_park` suit cars. Full paths, no spaces. Use the 1k files for drafts: most of a small render is reading 4k pictures.
- 5 to 7 million triangles, for pictures; 128 looks at 1600 wide takes about 4 minutes. `fine=3` for drafts and small pictures, `fine=4` the coarsest; from 2.5 on the tyres lose their blocks.
- What a stylist presses into the shell (wings, hips, folds, arches, bumpers, bowed glass) is in `Press.at`; each has a setting: `crown haunch crease dome flare scallop chin duck bow box`.
- Nose at +x, left side +y, ground at z = 0. One solid piece: wheels and doors don't move.
- To cut another outline into a smooth shell, use `cut`, `groove` and `sink` in that file. `cut` keeps a narrow band on both sides so that `sink` can round the edge: that thin highlight is what makes a gap look real.

## Learned

Building a whole room, or taking one into Unreal: read [the lessons from a marble hall](LESSONS.md) first.

- `noise` and `fbm` run from -1 to 1, not 0 to 1.
- Give a room all its lamps, a hundred if it has them: each place asks the ones that matter to it.
- A lamp shines along u x v. Dark room and bright window jambs: swap the sign of v.
- Put lamps where the photograph has its light. A bright patch on a floor mirrors one window pane.
- Try a colour with a `gain` line before rebuilding a piece.
- Textures over about 1000 px: `make_big_picture`, which uses all cores.
- Sawtooth shadows on cloth in low light: finer net or softer folds.
- Polished metal mirrors what it stands on: a gold globe on dark velvet has a black lower half. Put something pale under it or in front of it.
- Polished things need something to mirror: judge them under `around`, never under a plain grey `sky`.
- Scene line `around <view or all> file=<x.hdr> [turn=] [power=1] [seen=1]`: light, mirrors and background from a picture. `flake` on a stuff: metallic flakes under its coat.
- Hard outward edges catch light as if rounded by 2 mm, less on small pieces (at most 1/200 of the longest side). `edge=0.006` on the `view` line, or after `look`, makes them softer, `edge=0` sharp. Only the light changes, not the outline, and it costs 5 to 12% more time. Model the rounding yourself where the outline shows it: `block` has a radius.
- A stored closure can't use anything from outside itself; make it a `fn`.

## Work on the engine

`cd engine && blood test`. Speed and noise against Cycles: [bench](bench/README.md). The BVH comes from this repo's port of tinybvh (MIT); the cloth follows Open Cloth Sim (Apache-2.0).
