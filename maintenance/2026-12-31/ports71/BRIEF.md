# Porting the 71 repos marked Port in blood_render/REPOS.md

Shared brief for every package. Read AGENTS.md, blood_render/PORTS.md and blood_render/SCENES.md first. Your task message names your package.

## What counts as ported

- The repo's useful algorithm works in Blood, is reachable from a command or an existing feature, and has a test that would fail if it were wrong. Read the upstream source before writing. Do not write from memory of what the repo is about.
- Repos in one package often overlap. Write one implementation, take from each repo what it does best, and say in your notes what came from which. Never add a second version just to name a repo.
- If part of a repo cannot be done well, leave it out and record it. An honest `partial` or `not ported, because` is right. A stub, a renamed helper or a test that only checks that code ran is not.
- Keep it small. No options nobody asked for, no general frameworks.

## Code

- Blood only. Two packages: `blood_render/` (people, animals; `Mesh`, `Rig`, `Clip`) and `skills/place/engine/` (props, buildings, outdoors; `Solid`, `Piece`, `Stuff`). Both Z up, metres. They share geometry through OBJ and `place stage`.
- Names are global across a package, including examples. Prefix private helpers with your module's name.
- Start each file with upstream repo, commit, licence and what you changed. Keep required copyright notices.
- Results must be the same on every run. Random choices take a seed.
- One `<thing>_cli(args)` per command, and only short dispatch lines in `main.blood` and `agent.blood`, which other packages also edit. Existing commands and presets keep their output unless your task says otherwise.

## Build and test

    export BLOOD_CC=D:/Tools/llvm-20.1.8/bin/clang.exe PATH="/d/Tools/blood-0.0.28/bin:/d/Tools/llvm-20.1.8/bin:$PATH" BLOOD_JOBS=3
    blood check --all-errors                        # in blood_render or skills/place/engine
    blood test --engine native -k NAME              # your tests; the whole suite once at the end with BLOOD_NO_VERDICT_CACHE=1
    blood build blood_render.cli.main -o blood_render.exe
    blood build place.tool.main -o ../place.exe

Test on hard input, not only the easy case: closed and open meshes, several parts, concave shapes, odd sizes. Render a result with `place look` or `render`, open the picture and look at it. Numbers have missed faults that one picture showed.
Each command or test should take under a minute. Other agents share this PC.

## Hand over

- Work in your own checkout and commit there. Do not push, open a PR, edit README, PORTS, STATUS, SCENES or REPOS, or start other agents.
- Put upstream clones and scratch in an ignored or temporary folder and remove them. No downloaded assets in the commit.
- Write `maintenance/2026-12-31/ports71/<package>.md`: one table row per repo (repo and commit, file, done / partial / not ported, what was left out), the commands with one working example each, tests run with results, and known faults.
- One or two small JPEGs per package (under 150 KB each) in `assets/pr/t3/port-71-repos/`.
- Finish with: branch, commit SHA, test totals, and the partial or missing repos.
