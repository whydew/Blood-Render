import { useEffect, useRef, useState } from "react"
import {
  Check,
  Clock,
  FileIcon,
  Paperclip,
  RotateCcw,
  Send,
  X,
} from "lucide-react"
import { cn } from "cn"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { aroundMarks, closeUp, drawShot, shotWidth } from "@/lib/draw"
import { host, type Note } from "@/lib/host"
import {
  priorities,
  shotOf,
  store,
  useStore,
  yawOf,
  type Item,
  type Priority,
  type Shown,
} from "@/lib/store"
import { AttachmentTile, FileDropOverlay } from "@/t3code/attachments"
import {
  makeWorkspaceFileDropHandlers,
  splitTransferredFiles,
} from "@/t3code/workspaceFileDrop"
import { Ring } from "./ring"
import { PanelHeader, Small } from "./workspace"

const tone: Record<string, string> = {
  Urgent: "text-live",
  High: "text-warning",
  Low: "text-muted",
}

const count = (n: number, of: string) =>
  n > 0 && `${n} ${of}${n === 1 ? "" : "s"}`

function ago(utc: string, now: number) {
  const minutes = Math.floor((now - Date.parse(utc)) / 60_000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`
  return new Date(utc).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  })
}

/** The picture that goes with the note, moved in close on any marks. */
function Attached({ item }: { item: Shown }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const shot = item.snapshot ?? shotOf(item)
  const [w, h] = [44, 44]
  useEffect(() => {
    const el = canvas.current!
    const dpr = window.devicePixelRatio
    el.width = w * dpr
    el.height = h * dpr
    const g = el.getContext("2d")!
    g.scale(dpr, dpr)
    const [width, { height }] = [shotWidth(shot), shot.image]
    const view = closeUp(aroundMarks(shot.marks), width, height, w / h)
    const k = h / view.h
    drawShot(
      g,
      shot,
      { x: -view.x * k, y: -view.y * k, w: width * k, h: height * k },
      0.4
    )
  })
  const yaw = item.snapshot
    ? (item.snapshot.frame * 360) / item.count
    : yawOf(item)
  const marks = shot.marks.length
  return (
    <div className="flex items-center gap-3">
      <canvas
        className="shrink-0 rounded-md bg-video"
        ref={canvas}
        style={{ width: w, height: h }}
      />
      <div className="min-w-0 flex-1 text-xs leading-snug">
        <p>
          {item.snapshot
            ? "Goes with the earlier render"
            : "Goes with this view"}
          {item.count > 1 && (
            <span className="text-muted tabular-nums">
              , {Math.round(yaw)}°
            </span>
          )}
        </p>
        <p className="flex items-center gap-1.5 text-muted">
          {marks > 0 && <Ring className="size-3 text-mark" />}
          {item.snapshot
            ? "It changed while you wrote"
            : marks
              ? `${marks} ${marks === 1 ? "mark" : "marks"}`
              : "No marks"}
        </p>
      </div>
      {item.snapshot && (
        <Small
          icon={X}
          label="Use the new render instead"
          onClick={() => store.discardSnapshot(item)}
        />
      )}
    </div>
  )
}

function Compose({ item }: { item: Item }) {
  const { linked, notice, sending } = useStore()
  const picker = useRef<HTMLInputElement>(null)
  return (
    <form
      className="grid shrink-0 gap-3 px-3 pb-4"
      onSubmit={(e) => {
        e.preventDefault()
        void store.send(item)
      }}
    >
      <div className="rounded-lg border border-line bg-app focus-within:border-focus">
        <textarea
          aria-label="Note"
          className="block field-sizing-content max-h-64 min-h-28 w-full resize-none bg-transparent px-3 py-2.5 leading-normal outline-none placeholder:text-muted"
          disabled={!item.image}
          id="note"
          onChange={(e) => store.write(item, e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !e.ctrlKey) return
            e.preventDefault()
            void store.send(item)
          }}
          onPaste={(e) => {
            // Copied cells and web text bring a picture of themselves along. Keep those as text.
            const { files } = splitTransferredFiles(e.clipboardData)
            if (!files.length || e.clipboardData.types.includes("text/plain"))
              return
            e.preventDefault()
            store.attach(item, files)
          }}
          placeholder="What should change?"
          value={item.note}
        />
        {item.files.length > 0 && (
          <ul
            aria-label="Attached files"
            className="flex max-h-37 flex-wrap gap-2 overflow-y-auto px-2 pb-2"
          >
            {item.files.map((f) => (
              <AttachmentTile
                key={`${f.file.name} ${f.file.size} ${f.file.lastModified}`}
                name={f.file.name}
                onRemove={() => store.detach(item, [f])}
                size={f.file.size}
                url={f.url}
              />
            ))}
          </ul>
        )}
        <div className="flex items-center gap-1 border-t border-line p-2">
          <div className="min-w-0 flex-1">
            {item.image ? (
              <Attached item={item as Shown} />
            ) : (
              <div className="h-11" />
            )}
          </div>
          <input
            aria-label="Files to attach"
            hidden
            multiple
            onChange={(e) => {
              store.attach(item, Array.from(e.target.files ?? []))
              e.target.value = ""
            }}
            ref={picker}
            type="file"
          />
          <Small
            icon={Paperclip}
            label="Attach files, or drop them here"
            onClick={() => picker.current?.click()}
          />
        </div>
      </div>
      {notice && (
        <p className="text-xs text-warning select-text" role="alert">
          {notice}
        </p>
      )}
      <ToggleGroup
        aria-label="Priority"
        className="w-full gap-0.5! rounded-lg bg-app p-0.5"
        onValueChange={([v]: string[]) =>
          v && store.set(item, { priority: v as Priority })
        }
        value={[item.priority]}
      >
        {priorities.map((p) => (
          <ToggleGroupItem
            className="h-7 min-w-0 flex-1 rounded-md px-1 text-xs font-normal text-muted aria-pressed:bg-accent-surface aria-pressed:font-semibold aria-pressed:text-focus"
            key={p}
            title={`${p} priority`}
            value={p}
          >
            {p}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <button
        className="flex h-9 items-center justify-center gap-2 rounded-lg bg-accent font-semibold text-accent-ink hover:bg-focus disabled:bg-raised disabled:text-muted"
        disabled={!store.canSend(item)}
        title="Ctrl+Enter"
        type="submit"
      >
        <Send className="size-4" />
        {sending ? "Sending…" : linked ? "Send to agent" : "Save to inbox"}
      </button>
    </form>
  )
}

/** The saved picture, moved in close on the marks so they can be read this small. */
function NotePicture({ note }: { note: Note }) {
  const [style, setStyle] = useState<React.CSSProperties>({
    visibility: "hidden",
  })
  return (
    <img
      alt=""
      className="absolute max-w-none transition-opacity group-hover/shot:opacity-75"
      draggable={false}
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget
        const view = closeUp(note.around, w, h, 1)
        const k = 56 / view.h
        setStyle({
          width: w * k,
          height: h * k,
          left: -view.x * k,
          top: -view.y * k,
        })
      }}
      src={host.notePicture(note.id)}
      style={style}
    />
  )
}

function Sent({ note, item, now }: { note: Note; item: Item; now: number }) {
  const { undelivered } = useStore()
  return (
    <li className="flex gap-3 rounded-lg p-1.5 hover:bg-raised/60">
      <button
        aria-label="Turn to this view"
        className="group/shot relative size-14 shrink-0 overflow-hidden rounded-md bg-video"
        onClick={() => store.face(item, note.degrees, note.pitch)}
        title="Turn to this view"
        type="button"
      >
        <NotePicture note={note} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug wrap-anywhere whitespace-pre-wrap select-text">
          {note.text || (
            <span className="text-muted">
              {[count(note.marks, "mark"), count(note.files.length, "file")]
                .filter(Boolean)
                .join(" and ") || "The view"}
              , no words
            </span>
          )}
        </p>
        {note.files.length > 0 && (
          <ul
            aria-label="Attached files"
            className="mt-1.5 flex flex-wrap gap-1"
          >
            {note.files.map((f) =>
              f.picture ? (
                <li key={f.name} title={f.name}>
                  <img
                    alt={f.name}
                    className="size-8 rounded border border-line object-cover"
                    draggable={false}
                    src={host.attachment(note.id, f.name)}
                  />
                </li>
              ) : (
                <li
                  className="flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded border border-line px-2 text-[12px]"
                  key={f.name}
                  title={f.name}
                >
                  <FileIcon
                    aria-hidden
                    className="size-3.5 shrink-0 text-muted"
                  />
                  <span className="truncate">{f.name}</span>
                </li>
              )
            )}
          </ul>
        )}
        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 text-[12px] text-muted">
          {undelivered.has(note.id) && !note.done ? (
            <button
              className="flex items-center gap-1 text-live hover:underline"
              onClick={() => store.deliver(note.id, note.priority)}
              title="Saved to the inbox, but T3 didn't confirm it"
              type="button"
            >
              <RotateCcw className="size-3" /> Not delivered, try again
            </button>
          ) : note.done ? (
            <span className="flex items-center gap-1 text-accent">
              <Check className="size-3.5" /> Handled
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <Clock className="size-3" /> Waiting
            </span>
          )}
          {note.priority !== "Normal" && (
            <span className={cn(tone[note.priority])}>{note.priority}</span>
          )}
          <span>{ago(note.createdUtc, now)}</span>
        </p>
      </div>
    </li>
  )
}

export function Feedback({ item }: { item: Item }) {
  const { notes } = useStore()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000)
    return () => clearInterval(timer)
  }, [])
  const [dragging, setDragging] = useState(false)
  // The pointer only moves again once a drag is over, however it ended.
  useEffect(() => {
    if (!dragging) return
    const clear = () => setDragging(false)
    window.addEventListener("pointermove", clear)
    return () => window.removeEventListener("pointermove", clear)
  }, [dragging])
  const drop = makeWorkspaceFileDropHandlers({
    setDragActive: setDragging,
    addFiles: (files) => store.attach(item, files),
    addFolders: () => store.refuseFolders(),
  })
  const mine = notes.filter((n) => n.source === item.source.path).reverse()
  const waiting = mine.filter((n) => !n.done).length
  return (
    <aside
      aria-label="Feedback"
      className="relative flex h-full flex-col overflow-hidden rounded-lg bg-panel"
      {...drop}
    >
      {dragging && <FileDropOverlay />}
      <PanelHeader title="Feedback">
        <Small
          icon={X}
          label="Close feedback"
          onClick={() => store.toggleFeedback()}
        />
      </PanelHeader>
      <Compose item={item} />
      <section
        aria-label="Sent"
        className="flex min-h-0 flex-1 flex-col border-t border-line"
      >
        <PanelHeader
          detail={waiting ? `${waiting} waiting` : undefined}
          title="Sent"
        />
        {mine.length ? (
          <ul className="grid min-h-0 content-start gap-0.5 overflow-y-auto px-1.5 pb-2">
            {mine.map((n) => (
              <Sent item={item} key={n.id} note={n} now={now} />
            ))}
          </ul>
        ) : (
          <p className="px-3 text-xs leading-relaxed text-pretty text-muted">
            Nothing sent on {item.source.name} yet. Notes stay here, so you can
            see which ones the agent has handled.
          </p>
        )}
      </section>
    </aside>
  )
}
