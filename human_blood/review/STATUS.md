## 2026-12-30: Live review

- Replaced the initial strip experiment with single-angle Blood renders on project changes. The Windows host also watches PNGs and existing turntable strips.
- Blood check, build and the offscreen Windows interaction test passed. Two sample project swaps took 91 and 74 ms. Confirmed yaw, pan, zoom, tabs, freehand draft preservation, JSON/PNG output and priority via a mock T3 CLI.
- Opened the app with two ignored sample projects in `review/live/`. Removed the temporary harness and synthetic inbox.

## Automatic launch and orbit

- Blood CLI opens one Windows viewer per thread. Added continuous yaw and pitch through both poles, with orientation in the feedback JSON.
- The same 1.2 s offscreen drag delivered 19 updates before streaming and 148–190 after. Four 640 px streamed frames matched CLI PNGs pixel for pixel, including both poles and a view past vertical.
- Verified first-run compilation in a path with spaces, two tabs in one automatic window and idle renderer shutdown. Kept the two sample projects and existing feedback under `review/live/`.
- UI refresh in progress. Keeping the native streaming viewport and moving feedback into a dedicated side panel.
- Refreshed the WinForms header, viewport, priority controls and feedback sidebar. Checked two window sizes, confirmed Windows accepted dark caption colors, and verified an Urgent draft survived tab switching and saved locally.
- Rebased onto the latest default branch. Blood check, 11 tests and the executable build passed. Captured sample orbit and feedback views for the PR.

## Angle-matched references

- No existing reference format was present. Adding per-object image folders, a side-by-side viewer and nearest camera-direction matching in the desktop host.
- Verified 17 Windows interaction checks including all six named views, wrapped yaw, pitch past vertical, JPEG and PNG, tab changes, live replacement and feedback metadata. Local Sample Nora uses seven ignored Sample Omar renders for demonstration.
- Replaced the sample references with model-driven loading. Blood projects and kit files now send their pictures map once per worker. All 12 Blood tests passed and 13 Windows checks verified input changes, face/body selection and missing-file recovery.
