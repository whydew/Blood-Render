import { useEffect } from "react"

import { Cube } from "@/components/brand"
import { Workspace } from "@/components/workspace"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { host } from "@/lib/host"
import { isDraft, store, useStore } from "@/lib/store"

function shortcut(e: KeyboardEvent) {
  const item = store.current
  const target = e.target as HTMLElement
  if (!item || store.closing || e.defaultPrevented) return
  if (e.ctrlKey && e.key === "Tab") {
    // Works from the note too, where the arrows move the caret.
    e.preventDefault()
    return store.cycle(e.shiftKey ? -1 : 1)
  }
  if (target.isContentEditable || target.closest("[role=menu]")) return
  const key = e.key.toLowerCase()
  if (e.ctrlKey && key === "z") {
    // Otherwise the browser also undoes typing in the note, even without focus there.
    e.preventDefault()
    return store.undo(item)
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (key === " " && target.tagName !== "BUTTON") {
    e.preventDefault()
    store.spin()
  } else if (key === "r") store.setMode("rotate")
  else if (key === "p") store.setMode("pan")
  else if (key === "d") store.setMode("draw")
  else if (key === "f") store.fit(item)
  else if (key === "g" && item.source.project && item.views.length)
    store.toggleGrid(item)
  else if (key === "home") store.face(item, 0)
  else if (
    (key === "arrowleft" || key === "arrowright") &&
    !target.closest(
      "[role=dialog], [role=slider], [role=separator], [data-slot=toggle-group]"
    )
  ) {
    e.preventDefault()
    store.cycle(key === "arrowleft" ? -1 : 1)
  } else if (key === "[") store.strike(item, item.wantedPose - 1)
  else if (key === "]") store.strike(item, item.wantedPose + 1)
}

/** A file dropped outside Feedback would open in place of the page. */
function refuseDrop(e: DragEvent) {
  if (e.defaultPrevented) return
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = "none"
}

export function App() {
  const { items, current, closing, folder, problem } = useStore()
  useEffect(() => {
    void store.start()
    window.addEventListener("keydown", shortcut)
    window.addEventListener("dragover", refuseDrop)
    window.addEventListener("drop", refuseDrop)
    return () => {
      window.removeEventListener("keydown", shortcut)
      window.removeEventListener("dragover", refuseDrop)
      window.removeEventListener("drop", refuseDrop)
    }
  }, [])
  const title = current
    ? `${current.source.name} - Blood Review`
    : "Blood Review"
  useEffect(() => {
    document.title = title
  }, [title])

  return (
    <>
      {current ? (
        <Workspace item={current} />
      ) : (
        <main className="grid h-svh place-content-center justify-items-center gap-2 p-6 text-center">
          <Cube className="mb-3 size-12" />
          <h1 className="text-lg font-semibold">Nothing to review yet</h1>
          <p className="text-muted">
            {problem ??
              "Create or edit a character with blood_render and it opens here."}
          </p>
          <p className="max-w-xl text-xs wrap-anywhere text-muted select-text">
            Watching {folder}
          </p>
        </main>
      )}
      <AlertDialog
        onOpenChange={(open) => {
          store.closing = open
          store.changed()
        }}
        open={closing}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close without sending?</AlertDialogTitle>
            <AlertDialogDescription>
              {`Your unsent note on ${items
                .filter(isDraft)
                .map((i) => i.source.name)
                .join(", ")} will be lost.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep reviewing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void host.close()}
              variant="destructive"
            >
              Discard and close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
