# Face

Settings are starting points from one man with a GNM head; the pair decides.

## Eyes

- Iris dark enough to read from three metres; whites at .4 or less, darker toward the lid and the corners. White eyes stare.
- Clear coat 1, coat roughness .04 over a duller ball. The engine's own lamp leaves only a speck, so draw the key light's reflection in the material where the lamp stands, and keep it faint: at .10 it washed out iris and pupil.
- A dark lash line along the lid, painted into the skin under the lashes. Lashes alone vanish at speaking distance.
- **How open the eyes stand is half of a likeness.** One man was half asleep with bead eyes at .74 of his fitted lid opening and himself at .96, with an iris of .222 and a pupil of .088 of the ball. Lay the photograph beside it before you touch colours.
- Measure the gaze. In film the iris stood about two thirds up the opening; guessing the angle showed white underneath.

## Mouth

- Critics name it first every time. Teeth colour (.42, .36, .285), widened by a fifth so that they touch, lower row sunk .3 cm. Bend their shading normals 60% to the curve of the row, or each tooth catches its own light and the row flickers in speech.
- Everything inside darkens with depth toward dark red, not black. Tongue rough .6 and nearly without shine, or the lamp sits on it as a white blob.
- Lips matt with a wet line. Exaggerate lip shapes by 1.4 at most; at 1.65 critics called them rubber.

## Expression

- An actor who scowls all through a film has his scowl fitted as bone, so the captured shapes lack it. Give back .6 to .7 of it: at 1.0 the furrows never left his brow and critics took them for sculpted.
- Skin must crease where it folds, and the creases must come and go. MetaHuman files carry wrinkle masks for this.
- One brow, lip or eye shape at natural strength looks dead on a digital face. Play brows, lips and eyes larger than captured, then judge in a close crop.

## Skin

- Scatter profile in Unreal: mean free path .3, colour .35/.1356/.0875, extinction 18.6, distance scale 10. The engine's default bleeds red 2.7 mm and turns skin to wax.
- Pores as a 25 mm tile laid twice, the second larger and turned: slope, darker pits, rougher pits. A head's own picture has about 500 pixels across the face, too few for any of it. `blood_render.exe skin-detail pores pores.png`.
- Masks in the UV of a GNM head: oily, flushed, dark round the eyes. `skin-detail mask mask.png`. Flush and oil too strong look like dirt and a pimple of light on the nose.
- Throat and hands get the same material as the face, or the join shows at once.

## Neck and seams

- Head and body each bring a neck, one inside the other. With different bone weights the inner one breaks through as soon as the person bends. Near the join both take the body's weights and the same shading normals, and the body's edge goes under. Even out the shift over neighbouring points, or the throat falls into upright folds.
- To tell which part shows, give each material its own flat colour and render one picture in motion. That settled what half an hour of guessing had not.
- Some body models have a T-shirt baked into skin colour, shine and slope. At an open collar it looks like a necklace: paint it out of all three.

## Hair

- Strands, about 80,000 with 800 guides, on the head bone. The edge is what counts: 8 to 12 mm where density and thickness fall to nothing, a line that wanders, scalp paint that fades the same way. A dark paint edge makes a cap of good hair.
- Three levels of clumps, 1 to 2% of hairs that break the outline, a shine that shows the combing. Pomade: roughness .30, specular .6. At .43 and .34 it was a black cap.
- Brows and lashes ride on a moving face: mesh hairs carried by the nearest skin points, with soft shade painted under them. `skin-detail ink roots.txt ink.png`.

## Clothes

- Sewn from pieces and draped on the body, then skinned; the body under them cut away. Few long folds from where cloth is held, narrow creases at the elbow, calm cloth between.
- Collar and cuffs hide the two worst seams.
- Test in the widest poses of the performance. Skin through a shirt front and a shirt that ate its braces showed only there. Braces take their weights from the shirt point under them.
- More on clothes and soft bodies: [lessons from Valentina](../../../blood_render/examples/valentina/LESSONS.md).
