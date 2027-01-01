# Lips from a recording

For a character who says what someone says in a film or recording. From one minute of a 1950s film in December 2026: two men, mono sound with noise, one head a MetaHuman and one GNM. One clip, so take the order of things from here and test the numbers again.

## What to drive the lips with

1. **The speaker's own lips in the picture, where his face reads well.** Track landmarks, take the gap between the inner lips divided by the size of the face, and set "shut" from the lowest readings within about 4 s, because it drifts as he turns.
2. **The sound** for which mouth shape it is, and for all of it where the face is in profile, hidden or too small.
3. **When they disagree, trust the picture if the face is well seen.** Closures guessed from noisy sound kept one man's lips shut while the film showed them open, and he seemed to mumble. With the picture in charge his mouth opened in those places; that was checked in stills only.

For the sound, start with **Epic's own voice solver**, which comes with MetaHuman in Unreal. It was the largest single gain, for the GNM head as well. Match with the actors' lips from sound alone, 1 is perfect:

| | Rhubarb, and word times where it failed | Epic's solver |
|---|---|---|
| First man, a GNM head | .47 | .60 |
| Second man, a MetaHuman, often in profile | .15 | .56 |

Rhubarb heard too little in 18 of the 34 lines. Those fell back on the times of whole words.

## Judge the timing before you build on it

A word that starts with m, b or p starts with shut lips. So the film can judge any list of word times: how far open are the speaker's lips at those moments?

- **Take out the steady offset first.** Tools disagree on where a word starts. One aligner looked worse than the other (lips shut at 6 of 25 words against 13), only because it marked every word late. Moved .05 s earlier it was better: 16 of 25.
- **Choose that offset on the other words**, never on the word being scored, or every tool looks good.
- **Then judge the lips, not the times.** The better times made no better mouth. Match with the actors' lips, driven by sound alone, 1 is perfect:

| | Whisper's times | The aligner's, moved .05 s |
|---|---|---|
| First man | .47 | .43 |
| Second man, often in profile | .15 | .19 |

- **Score without the picture's help.** Lips that already borrow from the film scored .81 and .76 against that same film. That number cannot tell two timings apart.

## Tried, and not worth it here

| What | Result |
|---|---|
| [Scicom word aligner](https://huggingface.co/Scicom-intl/Where-Words-Begin-and-End-Whisper-Large-V3-Turbo), CC BY-NC 4.0 | The aligner above. Runs offline without a graphics card, about 10 minutes for the minute. Lips no better |
| GNM's larger face reader | Followed the small one by .85 to .95 on three weak lines, no better on any |
| Bodies read at the film's full frame rate, not 10 a second | In a 2 s trial, about as much added shake as added movement. The minute would have taken over two hours |

## Bodies: RGB MoCap

[RGB MoCap](https://github.com/toyxyz/toyxyz_RGBMocap) with FlowHMR, on 5 s of the same film with a nearly still camera, against SAM 3D Body at 10 pictures a second. The judge is how the film's own pixels move round both wrists, 88 steps for each man:

| | Follows the movement, 1 is perfect | Size of the movement, 1 is full |
|---|---|---|
| First man, SAM smoothed over .1 s | .90 | .70 |
| First man, FlowHMR | .93 | .67 |
| Second man, busy hands, SAM smoothed over .1 s | .69 | .68 |
| Second man, busy hands, FlowHMR | .81 | .51 |

It follows better and trembles less, but makes busy hands smaller, and its fingers stood open where he made fists. Not enough to change a film that works; worth a try where trembling is the trouble. It took 5 to 8 minutes a man on a card with 8 GB.

- **It runs without SMPL-X:** `--model flowhmr --body-model soma_x --camera static`. A moving camera needs one more file from Meta, on request. Its other model, ExMR, does need SMPL-X.
- **It takes one person unless told otherwise.** Look at the people it found, then name them with `--person`.
- **Blender:** the installer fetches it. With that step taken out, this route still wrote `.bvh` and `.fbx` files. Other FBX exports do call Blender.
- **Licences:** its own code is MIT, the FlowHMR weights are for non-commercial use, and the finger refinement needs MANO, which the owner must register for.
- `export` and `carry` read `.bvh` motion with `--bvh` ([captured people](../../../blood_render/SCENES.md#captured-people)). This capture was not tried with it.
