# Unreal

- One Unreal at a time. Send every build, import, still and film through one script that holds a lock, and have it print lines with "Failed to compile": they mean the grey default material is in your picture.
- The owner may have the editor open. Look at the process's command line before you ask for a lock to be broken.
- Judge thin hairs and teeth in pictures rendered at 150%. A live view at 75% breaks them into dots; report the live look apart.
- Clear coat and other hidden inputs cannot be reached from Python: use `MakeMaterialAttributes` with material attributes on.
- A material on a mesh with face shapes must be marked for morph targets, or it is drawn grey.
- Importing over a mesh never adds shapes: delete the asset first. An import with 125 shapes takes about two minutes, so put every cure that touches no other into one round.
- A mask texture that is white by default switches every effect on. Give each its own strength, 0 by default.
- Strand hair needs the HairStrands plugin. Undo the head bone's rest pose when attaching it.
- On a card with 8 GB, Nanite and virtual shadow maps together hung the driver; switch them off for one person on a stage.
- The first start after a change can take minutes: give a check a limit of ten, not three.
