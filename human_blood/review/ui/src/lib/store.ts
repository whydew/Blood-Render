import { useSyncExternalStore } from "react"
import { toast } from "sonner"

import { toPng, type Point, type Shot } from "./draw"
import {
  host,
  type HostMessage,
  type HostState,
  type Rendered,
  type Source,
} from "./host"
import { closestView, parseView, sameDirection, type View } from "./views"

export const priorities = ["Low", "Normal", "High", "Urgent"] as const
export type Priority = (typeof priorities)[number]
export type Mode = "rotate" | "pan" | "draw"

/** What the reviewer saw when they marked it. Kept whole if the render changes under a draft. */
type Snapshot = Shot & {
  revisionUtc: string
  frame: number
  pitch: number
  reference: string | null
}

export type Item = {
  source: Source
  views: View[]
  image: ImageBitmap | null
  revision: string
  revisionUtc: string
  /** Steps in a full turn: 360 for a project, the panels of a turntable strip, 1 for a still. */
  count: number
  frame: number
  pitch: number
  wantedFrame: number
  wantedPitch: number
  zoom: number
  x: number
  y: number
  marks: Point[][]
  note: string
  priority: Priority
  snapshot: Snapshot | null
  hideReference: boolean
  preferBody: boolean
}

const wrap = (n: number, by: number) => ((n % by) + by) % by
const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export const isDraft = (i: Item) =>
  i.note !== "" || i.marks.length > 0 || i.snapshot !== null
export const yawOf = (i: Item) => (i.frame * 360) / i.count
export const shotOf = (i: Item & { image: ImageBitmap }): Shot => ({
  image: i.image,
  marks: i.marks,
  column: i.source.project ? 0 : i.frame,
  columns: i.source.project ? 1 : i.count,
})
export const canTurn = (i: Item) => i.count > 1 && i.marks.length === 0

class Store {
  items: Item[] = []
  current: Item | null = null
  mode: Mode = "rotate"
  linked = false
  folder = ""
  /** A project that cannot be read or rendered right now. */
  problem: string | null = null
  sending = false
  closing = false
  turning = false
  drawing = false
  /** Reference pictures that failed to load. */
  broken = new Set<string>()

  private listeners = new Set<() => void>()
  private version = 0
  private rendering = false
  private hostProblem: string | null = null
  private guarded = false

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  snapshot = () => this.version
  changed() {
    this.version++
    for (const fn of this.listeners) fn()
    const guard = this.sending || this.items.some(isDraft)
    if (guard !== this.guarded) {
      this.guarded = guard
      void host.guard(guard)
    }
    void this.render()
  }

  async start() {
    host.listen((m) => {
      if (m.type === "state") this.receive(m)
      else if (m.type === "reference") this.referenceAdded(m)
      else if (this.sending)
        toast.info("Still sending your feedback. Close again in a moment.")
      else {
        this.closing = true
        this.changed()
      }
    })
    this.receive(await host.state())
  }

  private receive(state: HostState) {
    if (!state.items) return
    this.linked = state.linked
    this.folder = state.folder
    this.hostProblem = this.problem = state.problem
    const known = new Map(this.items.map((i) => [i.source.path, i]))
    const next = state.items.map((source) => {
      const views = source.references.map(parseView).filter((v) => v !== null)
      const old = known.get(source.path)
      known.delete(source.path)
      if (old) return Object.assign(old, { source, views })
      const item: Item = {
        source,
        views,
        image: null,
        revision: "",
        revisionUtc: "",
        count: source.project ? 360 : 1,
        frame: 0,
        pitch: 0,
        wantedFrame: 0,
        wantedPitch: 0,
        zoom: 1,
        x: 0,
        y: 0,
        marks: [],
        note: "",
        priority: "Normal",
        snapshot: null,
        hideReference: false,
        preferBody: false,
      }
      return item
    })
    // A deleted file keeps its tab while it still holds unsent feedback.
    for (const gone of known.values()) {
      if (
        isDraft(gone) ||
        (gone === this.current && (this.turning || this.drawing))
      )
        next.push(gone)
      else gone.image?.close()
    }
    this.items = next
    if (!this.current || !next.includes(this.current))
      this.current = next[0] ?? null
    this.changed()
  }

  private needsFrame(i: Item) {
    if (this.drawing) return false
    if (!i.image || i.revision !== i.source.revision) return true
    return (
      i.source.project &&
      (i.wantedFrame !== i.frame ||
        i.wantedPitch !== i.pitch ||
        (!this.turning && i.image.width !== 640))
    )
  }

  /** Renders the open tab until it matches what was asked for. One frame is in flight at a time. */
  private async render() {
    if (this.rendering) return
    this.rendering = true
    try {
      for (let i = this.current; i && this.needsFrame(i); i = this.current) {
        const { wantedFrame, wantedPitch } = i
        const { path, project } = i.source
        let next: Rendered
        try {
          next = project
            ? await host.frame(path, wantedFrame, wantedPitch, this.turning)
            : await host.still(path)
          this.problem = this.hostProblem
        } catch (e) {
          if (!this.items.includes(i)) continue
          this.problem = `${path.split(/[\\/]/).pop()}: ${message(e)}`
          this.changed()
          await new Promise((done) => setTimeout(done, 1000))
          continue
        }
        // A stroke that began meanwhile belongs to the picture under it.
        if (this.drawing || !this.items.includes(i)) next.image.close()
        else this.show(i, next, wantedFrame, wantedPitch)
      }
    } finally {
      this.rendering = false
    }
  }

  private show(i: Item, next: Rendered, frame: number, pitch: number) {
    if (i.image) {
      if (isDraft(i) && !i.snapshot) {
        i.snapshot = this.capture(i as Item & { image: ImageBitmap })
        i.marks = []
        if (this.mode === "draw") this.mode = "pan"
      } else i.image.close()
    }
    let count = i.count
    if (!i.source.project) {
      const width = i.source.strip
        ? Math.floor((next.image.height * 5) / 8)
        : next.image.width
      count = next.image.width % width === 0 ? next.image.width / width : 1
      frame = Math.round((i.frame * count) / i.count) % count
    }
    Object.assign(i, next, { count, frame, pitch })
    if (!i.source.project) i.wantedFrame = frame
    this.changed()
  }

  private capture = (i: Item & { image: ImageBitmap }): Snapshot => ({
    ...shotOf(i),
    revisionUtc: i.revisionUtc,
    frame: i.frame,
    pitch: i.pitch,
    reference: this.reference(i)?.path ?? null,
  })

  /** The picture shown beside the render, or null. */
  reference(i: Item): View | null {
    return i.hideReference
      ? null
      : closestView(i.views, yawOf(i), i.pitch, i.preferBody)
  }

  set(
    i: Item,
    change: Partial<Pick<Item, "priority" | "hideReference" | "preferBody">>
  ) {
    Object.assign(i, change)
    this.changed()
  }
  select(path: string) {
    this.current =
      this.items.find((i) => i.source.path === path) ?? this.current
    if (this.current?.snapshot && this.mode === "draw") this.mode = "pan"
    this.changed()
  }
  setMode(mode: Mode) {
    if (mode === "draw" && this.current?.snapshot) return
    this.mode = mode
    this.changed()
  }
  turn(i: Item, frame: number, pitch = i.wantedPitch) {
    if (!canTurn(i)) return
    i.wantedFrame = wrap(Math.round(frame), i.count)
    i.wantedPitch = i.source.project
      ? wrap(Math.round(pitch) + 180, 360) - 180
      : 0
    if (!i.source.project) i.frame = i.wantedFrame
    this.changed()
  }
  zoomBy(i: Item, factor: number, fromCenterX = 0, fromCenterY = 0) {
    const zoom = Math.max(0.25, Math.min(16, i.zoom * factor))
    i.x += (fromCenterX - i.x) * (1 - zoom / i.zoom)
    i.y += (fromCenterY - i.y) * (1 - zoom / i.zoom)
    i.zoom = zoom
    this.changed()
  }
  fit(i: Item) {
    i.x = i.y = 0
    i.zoom = 1
    this.changed()
  }
  undo(i: Item) {
    i.marks.pop()
    this.changed()
  }
  discardSnapshot(i: Item) {
    i.snapshot?.image.close()
    i.snapshot = null
    this.changed()
  }
  write(i: Item, note: string) {
    i.note = note
    // An unmarked snapshot existed only for the note.
    if (note === "" && i.snapshot?.marks.length === 0) this.discardSnapshot(i)
    else this.changed()
  }

  addReference(i: Item) {
    const yaw = Math.round(yawOf(i))
    const taken = i.views.some((v) => sameDirection(v, yaw, i.pitch))
    void host.addReference(i.source.path, yaw, i.pitch, taken)
  }
  private referenceAdded(m: Extract<HostMessage, { type: "reference" }>) {
    if (m.result === "taken")
      toast.info(
        "This angle already has a picture. Replace it in the folder that just opened."
      )
    if (m.result === "failed")
      toast.error("Couldn't add the picture", { description: m.error })
    const item = this.items.find((i) => i.source.path === m.path)
    if (m.result === "added" && item) this.set(item, { hideReference: false })
  }

  canSend = (i: Item) =>
    !this.sending &&
    !!i.image &&
    (i.snapshot !== null || i.marks.length > 0 || i.note.trim() !== "")

  async send(i: Item) {
    if (!this.canSend(i)) return
    this.sending = true
    this.changed()
    const { priority } = i
    let path: string
    try {
      const shot =
        i.snapshot ?? this.capture(i as Item & { image: ImageBitmap })
      path = await host.submit({
        name: i.source.name,
        source: i.source.path,
        revisionUtc: shot.revisionUtc,
        priority,
        note: i.note.trim(),
        frame: shot.frame,
        frames: i.count,
        degrees: (shot.frame * 360) / i.count,
        pitch: shot.pitch,
        reference:
          shot.reference && !this.broken.has(shot.reference)
            ? shot.reference
            : null,
        strokes: shot.marks,
        png: toPng(shot),
      })
    } catch (e) {
      this.sending = false
      this.changed()
      toast.error(
        "Couldn't save your feedback. It's still here, so you can try again.",
        { description: message(e) }
      )
      return
    }
    i.snapshot?.image.close()
    Object.assign(i, { snapshot: null, marks: [], note: "" })
    this.changed()
    if (this.linked) {
      try {
        await host.notify(path, priority)
        toast.success("Sent to the agent", {
          description: `${priority} priority. It's queued in the T3 thread.`,
        })
      } catch (e) {
        toast.warning("Saved, but T3 didn't confirm it", {
          description: `${message(e)}. Your feedback is in ${path}`,
          duration: Infinity,
          closeButton: true,
        })
      }
    } else toast.success("Saved to the inbox", { description: path })
    this.sending = false
    this.changed()
  }
}

export const store = new Store()
export function useStore() {
  useSyncExternalStore(store.subscribe, store.snapshot)
  return store
}
