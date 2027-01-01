# Blind review of a digital person

## Scale

| Score | Meaning |
|---|---|
| 95-100 | Taken for a frame of film, also close up and beside a photograph |
| 80-94 | Taken for a frame of film at first look; the difference shows only when searched for |
| 60-79 | Good digital double; clearly computer-made within a few seconds |
| 40-59 | The right person, plainly a 3D model |
| under 40 | Wrong or unfinished |

Pass: every judge gives 80 in the same round on the same pictures. Stills and motion are two results, both reported. No averaging across judges or rounds. Overall is at most 10 above the weakest view.

## Round

- Judged views: one large face in shadow, one in the light, one mouth wide open, one half figure, one full figure, one turned away from the camera. The same seconds every round, straight from the engine at 1440x1080 or more, chosen before the work and not for looks.
- Motion: 5 s of film at 30 pictures a second with speech and a gesture in it, plus a strip of 24 pictures.
- Open every picture at full size yourself first.
- Critics during the work: two fresh ones, from different makers. Judges at the end: three. None sees scores, notes, known faults or another's answer. Nothing in the folder changes while they look.
- Check every finding in a crop, then write: confirmed (who cures it), not followed (why), leave alone.
- A judge who could not open pictures, skipped some or gave no score is reported as that. Never fill it in.

A strip from a film: `ffmpeg -i motion.mp4 -vf "select=gte(n\,63),scale=400:-1,tile=6x4" -frames:v 1 strip.png`

## Brief to give (fill in the brackets)

> You are one of several independent judges. Read only: change nothing, render nothing, start no other agents. Open no scripts, logs, notes or earlier reviews; judge what you see. The pictures stay on this computer.
>
> [Folder] shows a digital [person, year], [what they do]. The goal is that a picture is taken for a frame of film. Judge that strictly; a kind score does harm. Photographs: [folder]. Film of the motion: [file], as a strip: [file]. Open pictures one by one at full size; crop ours and the photograph equally before you call something a fault.
>
> No points are lost for: [the empty stage, small differences of age or hair day, ...].
>
> [Scale above.]
>
> Give: 1. per view a score each for eyes, mouth, skin, hair, clothes, light, and the view. 2. Motion: one score, and what gives it away. 3. Overall. 4. What gives each view away FIRST. 5. At most 12 faults, worst first: view, place in pixels, what is wrong, what the photograph or life shows, how sure you are, points it costs. 6. What already looks real and must be left alone. 7. The three changes that would raise the score most.

## What three rounds on one man taught

Two critics from different makers scored six stills and the motion.

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Stills, first critic | 40 to 55 | 42 to 52 | 44 to 55 |
| Stills, second critic | 41 to 58 | 46 to 66 | 43 to 68 |
| Motion | 32 / 42 | 40 / 52 | 38 / 56 |

Between 1 and 2 came real hair, clothes, a joined neck and breath. Between 2 and 3 came wider eyes, new teeth, blinks, stance and hair shine. The owner saw a large step; the scores hardly moved, because every critic starts with the same three things. **Two rounds without a gain you can see: change the method, not the numbers.**

## Open

Each needs a new method:

- **Mouth and cheeks.** GNM's 68 named shapes do carry cheek and jaw along (a full smile moves skin 2 to 3 cm from the lips by .5 cm), but the smile cuts a hard upright crease at each corner and the cheek puff is weak. [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit) (MIT) has rounder corners and a stronger puff to copy from.
- **Upper lids.** A GNM head has no fold above the eye. It must be modelled, and must open and close with the lid. For the open shape: Blender Studio's Human Base Meshes (CC0). For how a crease moves in a blink: [MHR](https://github.com/facebookresearch/MHR) (Apache-2.0).
- **Cloth that answers.** Folds from one stance ride along. Correctives at elbow, armpit and hip, or a simulation of the whole performance.
- **Hands.** Nails, knuckles and a pose of their own.
