# Lips from a recording

For a character who says what someone says in a film or recording. From one minute of a 1950s film in December 2026: two men, mono sound with noise, one head a MetaHuman and one GNM. One clip, so take the order of things from here and test the numbers again.

## What to drive the lips with

1. **The speaker's own lips in the picture, where his face reads well.** Track landmarks, take the gap between the inner lips divided by the size of the face, and set "shut" from the lowest readings within about 4 s, because it drifts as he turns.
2. **The sound** for which mouth shape it is, and for all of it where the face is in profile, hidden or too small.
3. **When they disagree, trust the picture if the face is well seen.** Closures guessed from noisy sound kept one man's lips shut while the film showed them open, and he seemed to mumble. That is the cause; the cure was still waiting to be judged in pictures.

Noisy sound is the weak link: a lip-sync tool that works from sound heard too little in 18 of 34 lines. Those fell back on the times of whole words.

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

## Not tried yet

[RGB MoCap](https://github.com/toyxyz/toyxyz_RGBMocap) with [ExMR](https://github.com/twehrbein/ExMR) reads body and fingers of several people from one film. Know before you start:

- It took about 54 GB with the ExMR models, and still needs the SMPL-X and MANO files, which the owner must register for.
- Its own code is MIT; ExMR's terms are educational, research and nonprofit, and SMPL-X and MANO have their own. Ask the owner before anything commercial.
- Its installer fetches Blender, and its FBX export uses it. Its BVH writer does not. Blood Render does not read `.bvh` motion yet (`bvh.blood` is about rays).
