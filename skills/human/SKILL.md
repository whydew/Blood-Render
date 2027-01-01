---
name: human
description: Make a digital person in Unreal look and move like a filmed real one - skin, eyes, mouth, hair, clothes, light, body and face performance. Use when a character looks like a model, a doll or wax, when it trembles, pops or stares, when a captured or filmed performance is put on a character, or when a crew for a human is asked for. For rooms and props, use place.
---

# Human

Make a person people take for a filmed one. The working unit is the **pair**: your picture from Unreal and a photograph of the person, same crop, same size. Then the **strip**: pictures in a row, because a still hides trembling and an average hides everything.

Whole person, or look and performance together: use the crew, [human-lead](../human-lead/SKILL.md). One fault: cure it yourself with this page.

**Where this stands.** Tried on one speaking man with a GNM head, December 2026. Blind critics gave his stills 40 to 68 and his motion 32 to 56 of 100; nobody has passed 80. Say so when you promise a result. What is still open: [references/review.md](references/review.md#open).

## Standing rules

- A real person's pictures, scans, meshes and hair are a likeness: keep them out of git and off other services unless the owner says otherwise, each time. Plain likeness, never caricature.
- The capture serves the character. Where following it exactly looks unreal, leave it.
- Tools: `blood_render.exe` makes hair, cloth weights, faces and maps; `blood_render.exe schema` lists them. New generators and filters in Blood.

## In this order

Each step shows up faults of the next one. The other way round you tune against things that will go.

1. **Steady.** [references/motion.md](references/motion.md). Done when `tracks check` is under its limits and a strip shows no jump.
2. **Outline.** Real hair with a soft edge, real clothes with a collar, right shoulders. From five metres these are the person. Done when the black outline of ours and of the photograph could be the same person.
3. **Light.** One soft key from the side and above, a fill at a third of it, an edge light behind, focus on the eyes. Flat light turns the best skin to wax.
4. **Eyes, then mouth.** [references/face.md](references/face.md). Critics name them first in every picture.
5. **Skin.** Same page. Pores and uneven shine first, colour second.
6. **Life.** Breath, wandering weight, fingers that never hold quite still, a gaze that rests and then jumps, a brow that lets go between thoughts.

In Unreal, read [references/unreal.md](references/unreal.md) before the first import. If the person speaks to a recording, read [references/speech.md](references/speech.md) before you drive the lips.

## Look for, roughly in the order they give a character away

1. Trembling, popping, a head that snaps.
2. Eyes: pale iris, bright whites, no dark line along the lid, no light in them, looking at nothing.
3. Mouth: a row of pegs, a black hole, thick shiny lips, all lower teeth on show.
4. Hair as a cap: hard edge, one sheet, a wedge before the ear.
5. An expression that holds through everything that is said.
6. Seams: neck, wrist, another skin tone on hands and throat.
7. Skin of one shine, or speckled like dirt; red light bleeding through nose and ears.
8. Thin hairs broken into dots; edges with a halo.
9. Cloth with lumps all of one size, no weave, no seams.
10. A body that stands still while the face works.

Find the cause before the cure: switch one thing off and look. Dotted brows were neither the hairs nor their colour but a picture rendered at 75%.
