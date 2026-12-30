# Status

## 2026-12-30: README and port list

- Rewrote both READMEs after running the commands, and added `PORTS.md`, the outside repos to port and in which order. No port has started.
- Fixed `sculpt`, which failed when `--out` had no folder in it (its own default too).

## 2026-12-30: Maya (approved 2026-12-26) in Blood

- Added `studio` (body and portrait sheets) and `carry` (rigged glTF, 10 checks). Input is the final fit, converted once into the ignored `test_run/maya26/`.
- Review corrections built in: seat and thigh curve, hems, ankles, nails, jaw, nostrils, nose bridge, uneven locks and temple wisps, straps resting on the skin.
- Result: `test_run/maya26/out/{body,bust}.png`, `test_run/maya26/export/`. All 10 checks pass, and preset `nora` exports byte for byte as before.
- Skin is one tone now; creases and muscle shading come from the approved body drawing (`<who>_body_sheet.png` in the fit folder), laid on by `paint_form` in `studio.blood`.
- Open: arm and hand detail is softer than drawn, the face is a little more orange than the body, hair ends are blunter than drawn, and the exported hair is cards, plainer than the strands on the sheets.
