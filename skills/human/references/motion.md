# Motion

## Take the tremble out, keep the acting

Measured on 10 s of a captured speech: head wobble 1.16 degrees, hands .36, and it was seen as trembling at once. After the cure: head .34, hands .03, and two fresh critics looking for trembling found none.

```bash
blood_render.exe tracks demo in.csv                      # a made-up head to try it on
blood_render.exe tracks check in.csv 30                  # wobble, worst seconds, fastest turns
blood_render.exe tracks steady in.csv rules.txt out.csv
```

`in.csv` has a name over each column and one frame a line: `shot` (cuts), `head.qx head.qy head.qz head.qw` (a turn), anything else a plain track. `rules.txt`, one part a line, for 30 frames a second:

```
# part  order  pull  meant  trust
head    3      3000  0.35   5
spine*  3      3000  0.3    6
hand*   3      400   0.7    9
lip*    3      0.25  0.12   0
brow*   3      60    0.06   0.5
crease* 3      1500  0.03   0
look*   1      20    0.05   0.3
```

`pull` is how hard a track is held, `meant` how large a change counts as acting, `trust` how far off a frame may lie before it is a misreading. Turns in degrees, face tracks from 0 to 1.

- **Plain smoothing is the wrong tool.** Enough of it to stop the shake also removes nods and blinks. This filter lets go where the change is large enough to be meant.
- **Filter at the source**, on the captured frames, shot by shot, before anything is mixed.
- **Other tracks, other numbers.** Head and trunk held hard, arms less, brow and cheeks firmly, creases hardest. Lips hardly at all, or speech turns to mush. Eyes with order 1, so they rest and jump.
- **Split the face.** Capture shapes often move brow and mouth together. Part them into upper and lower face, so the brow can be calm while the lips stay quick.
- **Making a face bigger makes its noise bigger.** Smooth, then judge the gain.
- **Tracking errors are not noise.** A head that turned 2,107 degrees a second was a lost face. Ease through turns above 300 degrees a second for a head and 280 for a hand.
- The film's own camera path must be smoothed too (.8 s), or the person seems to shake against the frame.

## Put life back

A steady body is a statue. Add on top:

- Breath in chest and shoulders, about .5 and 1 degree, once in 3.8 s, unevenly.
- Slow wandering of the spine, .35 degrees over 2 s.
- Fingers drifting 4.5 degrees, each in its own time. Hand readers give all four the same curl, and critics call it a claw.
- Gaze jumps of 1 to 5 degrees every .5 to 2.4 s.
- A blink every 2 to 5.5 s, both eyes at once, none where the lids are nearly shut. Deciding for each eye alone gives winks.
- Legs hidden by clothes or the picture's edge are guesses: mix them half and half with a person standing.

All of it is below what anyone would name, and all of it is missed when absent.

## Check

1. `tracks check` on the final tracks: body and hands under .1 degrees, head under .5.
2. Read the worst seconds, not the average. A right hand was under .09 degrees half the time and still jerked 4 degrees in five places.
3. Film 5 s at 30 pictures a second. 15 a second hides a tremble. Look at the cuts and where the tracker lost the person.
