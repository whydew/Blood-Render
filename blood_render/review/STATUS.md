## 2026-12-30: Live review

- Replaced the initial strip experiment with single-angle Blood renders on project changes. The Windows host also watches PNGs and existing turntable strips.
- Blood check, build and the offscreen Windows interaction test passed. Two sample project swaps took 91 and 74 ms. Confirmed yaw, pan, zoom, tabs, freehand draft preservation, JSON/PNG output and priority via a mock T3 CLI.
- Opened the app with two ignored sample projects in `review/live/`. Removed the temporary harness and synthetic inbox.

## Automatic launch and orbit

- Blood CLI opens one Windows viewer per thread. Added continuous yaw and pitch through both poles, with orientation in the feedback JSON.
- The same 1.2 s offscreen drag delivered 19 updates before streaming and 148–190 after. Four 640 px streamed frames matched CLI PNGs pixel for pixel, including both poles and a view past vertical.
- Verified first-run compilation in a path with spaces, two tabs in one automatic window and idle renderer shutdown. Kept the two sample projects and existing feedback under `review/live/`.
- Refreshed the WinForms header, viewport, priority controls and feedback sidebar. Checked two window sizes, confirmed Windows accepted dark caption colors, and verified an Urgent draft survived tab switching and saved locally.
- Rebased onto the latest default branch. Blood check, 11 tests and the executable build passed. Captured sample orbit and feedback views for the PR.

## Angle-matched references

- No existing reference format was present. Adding per-object image folders, a side-by-side viewer and nearest camera-direction matching in the desktop host.
- Verified 17 Windows interaction checks including all six named views, wrapped yaw, pitch past vertical, JPEG and PNG, tab changes, live replacement and feedback metadata. Local Sample Nora uses seven ignored Sample Omar renders for demonstration.
- Replaced the sample references with model-driven loading. Blood projects and kit files now send their pictures map once per worker. All 12 Blood tests passed and 13 Windows checks verified input changes, face/body selection and missing-file recovery.

## shadcn/ui page

- Replaced the hand-drawn WinForms controls with a React and shadcn/ui page in WebView2. Blood still renders every view. The inbox files and the T3 message have the same format.
- Checked in the real window on copied projects: five streamed views match CLI PNGs pixel for pixel, including both poles; about 90 frames in a 1.2 s drag; idle renderer shutdown; sending, a failing T3 and no T3; drafts across a changed, half-written and deleted file; strips and stills; first launch from a path with spaces.
- Blood check, lint and all 15 tests passed.
- **Add reference** opened the test machine's own file picker (RustyFiles replaces the Windows one there). Adding a picture end to end was checked with the older Windows dialog in a throwaway build.
- Open: picking a file through RustyFiles itself needs one try by hand.

## Original layout, refined

- Brought back the first viewer's arrangement (tabs, tools, render beside reference, compass, feedback on the right) as docked panels that resize and close. Took greys, type and the seek bar from StreamBridge.
- Added a timeline with angle previews, a clickable compass, a reference wipe, a list of sent notes with Waiting and Handled, and 1280 px frames at rest.
- Checked in the real window on copied projects: five 1280 px views match CLI PNGs pixel for pixel, about 95 frames in a 1.2 s drag, about 40 a second while spinning, retry after a failed T3 call, and notes turning Handled when their files move.

## Attach files to feedback

- Added drag and drop, paste and a file button to the Feedback panel. The drop handler is T3 Code's, unchanged. Files go into `<note id>.files/` and the note lists them under `attachments`.
- Checked in the real window with drag events sent to the page: pictures, text, an empty file and 30 MB arrive byte for byte; repeated names, a folder, a file over 50 MB, a file deleted before sending, and a drop outside the panel are handled.
- Open: a drag from a real file manager and the paperclip's file picker need one try by hand.

## Files inside the note

- The note field is now a small Tiptap editor, as in T3 Code, so a file can sit in the sentence as a chip. Pictures keep a thumbnail above the text and other files get one quiet line. Repeated names are numbered.
- Checked in the real window in dark and light: pasting mid-sentence, dropping, undo and redo, removing a thumbnail, switching characters, and sending. The saved note names each placed file in square brackets.

## Trial poses

- A row under the render picks a pose, which streams live and orbits. Pictures with a `blood_render.poses/v1` file beside them step through their panels. Notes gained a `pose`.
- Checked in the real window: picking, stepping, orbiting, a draft kept over tab changes and over an edit in a pose, notes from a project and from a picture, returning to a sent note's pose, a note from before poses, stills and turntable strips. Dragging is as fast in a pose as at rest, and the rest view still matches the CLI pixel for pixel.

## Millimetre grid

- Added a **Grid** switch that shows Blood's `grid` picture for the nearest reference. The page only draws it and passes on clicks and zoom.
- Checked in the real window on three projects: opening, a click and zoom to 1 mm lines, turning to the 39 degree picture, a picture without a camera, and Draw closing the grid.
- Open: marks are still drawn on the render, not on the grid.

## Many tabs

- Tabs scroll with the wheel and fade where there are more, **All** opens a grid of every picture, arrows and Ctrl+Tab cycle, and plain pictures keep a thumbnail of the whole picture instead of a blank corner.
- Checked in the real window with 16 and 18 tabs: scrolling to the end, picking from the grid, a full circle by keyboard, and arrows left to the caret inside a note.

## Feedback stuck in T3's queue

- Notes are held while the thread is busy, then go as one message for what is still in the inbox. Before, each note queued its own message, which stayed after the note was handled, and a T3 slower than 15 s looked like a failure, so trying again queued copies.
- Checked in the real window with a stand-in `t3.cmd`: free, busy, handled meanwhile, waiting for an answer, an 18 s send, failure and retry, closing and reopening. Open: one try against a live thread.

## Characters turn on the graphics card

- `live.blood` writes any character once, plain mesh or studio figure. `ui/src/lib/live.ts` draws it with WebGL while it moves, and Blood's own picture replaces that when the view rests. Models are kept in `%LOCALAPPDATA%\BloodReview\live`; an older one shows while a new one is made. `studio_view.blood` opens a fitted studio character as a project.
- Measured in the real window: a fitted person drags at 60 new pictures a second at 1280 px, one for every pointer move the test sent, against 0.6 s for a 384 px picture before, and opens in 2.2 s with the window's own start once saved. The drawing matches Blood's picture closely (PSNR 51 and 52 dB for meshes, 37 dB for the studio).
- Open: poses other than rest are still drawn by Blood. A studio picture at rest takes 2.5 to 5 s, and while turning it has baked shadows only.
