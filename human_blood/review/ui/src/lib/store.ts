import { Live } from "@/lib/live"
import { useSyncExternalStore } from "react"

import {
  drawCell,
  newSheet,
  portrait,
  thumbnail,
  sheet,
  toPng,
  type Point,
  type Shot,
} from "./draw"
import {
  host,
  restWidth,
  type HostMessage,
  type HostState,
  type Note,
  type Rendered,
  type Source,
  type Spot,
} from "./host"
import { token, words, written, type Attachment } from "./note"
import { closestView, parseView, sameDirection, type View } from "./views"

export const priorities = ["Low", "Normal", "High", "Urgent"] as const
export type Priority = (typeof priorities)[number]
export type Mode = "rotate" | "pan" | "draw"
export type Compare = "beside" | "wipe" | "off"

/** What the reviewer saw when they marked it. Kept whole if the render changes under a draft. */
type Snapshot = Shot & {
  revisionUtc: string
  frame: number
  pitch: number
  pose: string | null
  reference: string | null
}

/** The same limit as a T3 message. */
const maxFileBytes = 50 * 1024 * 1024

export type Item = {
  source: Source
  views: View[]
  image: ImageBitmap | null
  revision: string
  revisionUtc: string
  /** The model on the graphics card. */
  live: Live | null
  /** The revision `live` was made from. Null until the host has answered, for every project. */
  liveRevision: string | null
  liveAsked: boolean
  /** Whether the image is a drawing of `live` that Blood's own picture still has to replace. */
  sketch: boolean
  /** Steps in a full turn: 360 for a project, the panels of a turntable strip, 1 for a still. */
  count: number
  frame: number
  pitch: number
  wantedFrame: number
  wantedPitch: number
  /** The pose on show, counted in `source.poses`. */
  pose: number
  wantedPose: number
  /** What stretches in that pose. */
  says: string
  /** Panels in a picture of poses, otherwise 1. */
  panels: number
  zoom: number
  x: number
  y: number
  marks: Point[][]
  note: string
  /** Files that go with the note, whether or not they are placed in it. */
  files: Attachment[]
  priority: Priority
  snapshot: Snapshot | null
  compare: Compare
  /** Where the wipe divider sits, from 0 to 1. */
  wipe: number
  preferBody: boolean
  /** Whether the millimetre grid stands in for the render, and where its zero is. */
  grid: boolean
  spot: Spot
  /** The face in the character list, and the revision it shows. */
  face: string | null
  /** The whole picture, for the overview. */
  thumb: string | null
  faceRevision: string
  /** How much of the frame's width the character needs, from 0 to 1. */
  reach: number
  /** Turn bar previews for one revision and pitch. `done` counts the frames drawn so far. */
  previews: { key: string; canvas: HTMLCanvasElement; done: number } | null
}
export type Shown = Item & { image: ImageBitmap }

const middle: Spot = { at: "-", right: 0, up: 0 }

const wrap = (n: number, by: number) => ((n % by) + by) % by
const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export const isDraft = (i: Item) =>
  i.note !== "" ||
  i.files.length > 0 ||
  i.marks.length > 0 ||
  i.snapshot !== null
export const yawOf = (i: Item) => (i.frame * 360) / i.count
export const shotOf = (i: Shown): Shot => ({
  image: i.image,
  marks: i.marks,
  column: i.source.project ? 0 : i.panels > 1 ? i.pose : i.frame,
  columns: i.source.project ? 1 : i.panels > 1 ? i.panels : i.count,
})
export const canTurn = (i: Item) => i.count > 1 && i.marks.length === 0
export const canPose = (i: Item) =>
  i.source.poses.length > 1 && i.marks.length === 0
/** The model on the graphics card stands at rest. Blood draws every other pose, as it bends the mesh. */
const liveOf = (i: Item) => (i.wantedPose === 0 ? i.live : null)
const previewKey = (i: Item) => `${i.source.revision} ${i.pitch} ${i.pose}`

class Store {
  items: Item[] = []
  notes: Note[] = []
  current: Item | null = null
  mode: Mode = "rotate"
  linked = false
  folder = ""
  /** A project that cannot be read or rendered right now. */
  problem: string | null = null
  /** One line above the note field, such as a picture that could not be added. */
  notice: string | null = null
  /** Puts files at the caret of the open note. The editor sets this. */
  place: ((files: Attachment[]) => void) | null = null
  /** Notes saved to the inbox that T3 did not confirm. */
  sending = false
  closing = false
  turning = false
  drawing = false
  spinning = false
  /** Whether the Feedback panel is open. */
  feedback = true
  /** Reference pictures that failed to load. */
  broken = new Set<string>()

  private listeners = new Set<() => void>()
  private version = 0
  private attached = 0
  private rendering = false
  private moved = 0
  private settle = 0
  private hostProblem: string | null = null
  private guarded = false

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  snapshot = () => this.version
  changed() {
    this.drawLive()
    this.version++
    for (const fn of this.listeners) fn()
    const guard = this.sending || this.items.some(isDraft)
    if (guard !== this.guarded) {
      this.guarded = guard
      void host.guard(guard)
    }
    void this.render()
    void this.fetchLive()
  }

  /** Whether Blood may be asked for pictures: not while it is making the model for the graphics card. */
  private ready = (i: Item) =>
    !i.source.project || i.liveRevision === i.source.revision

  /** Draws the wanted view on the graphics card, at once. */
  private drawLive() {
    const i = this.current
    if (!i || !liveOf(i) || this.drawing) return
    if (
      i.image &&
      i.wantedFrame === i.frame &&
      i.wantedPitch === i.pitch &&
      i.pose === 0 &&
      i.revision === i.liveRevision
    )
      return
    // A new model must not replace the finished picture of an older one before anything moves, unless it is newer.
    const image = i.live!.draw((i.wantedFrame * 360) / i.count, i.wantedPitch)
    if (!image) {
      // The graphics card was reset. The host still has the model.
      i.live = null
      i.liveRevision = null
      return
    }
    this.moved = performance.now()
    const revisionUtc =
      i.liveRevision === i.source.revision ? i.source.changedUtc : i.revisionUtc
    this.show(
      i,
      { image, revision: i.liveRevision!, revisionUtc, says: "" },
      i.wantedFrame,
      i.wantedPitch,
      i.wantedPose,
      true
    )
  }

  /** Brings the models in: first the open one as it was saved, then up to date, then the others one by one. */
  private async fetchLive() {
    const wanting = (i: Item | null) =>
      i && i.source.project && !i.liveAsked && !this.ready(i) ? i : null
    const i =
      wanting(this.current) ??
      (this.items.some((o) => o.liveAsked)
        ? null
        : this.items.find((o) => wanting(o)))
    if (!i) return
    i.liveAsked = true
    try {
      for (const kept of i.liveRevision === null ? [true, false] : [false]) {
        const { data, revision } = await host.live(i.source.path, kept)
        // Taking in another model holds the page up for a moment, which would show in a drag.
        while (i !== this.current && (this.turning || this.spinning))
          await new Promise((done) => setTimeout(done, 200))
        if (!this.items.includes(i)) return
        if (data.byteLength || revision === i.source.revision) {
          i.live?.free()
          i.live = data.byteLength ? new Live(data) : null
          i.liveRevision = revision
        }
        this.changed()
        if (this.ready(i)) break
      }
    } catch (e) {
      // Blood's own pictures still work, only slower.
      console.error(e)
      i.liveRevision = i.source.revision
    } finally {
      i.liveAsked = false
    }
    this.changed()
  }

  async start() {
    host.listen((m) => {
      if (m.type === "state") return this.receive(m)
      if (m.type === "reference") return this.referenceAdded(m)
      if (this.sending)
        this.notice = "Still sending your note. Close again in a moment."
      else this.closing = true
      this.changed()
    })
    this.receive(await host.state())
  }

  private receive(state: HostState) {
    if (!state.items) return
    this.linked = state.linked
    this.folder = state.folder
    this.notes = state.notes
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
        live: null,
        liveRevision: null,
        liveAsked: false,
        sketch: false,
        count: source.project ? 360 : 1,
        frame: 0,
        pitch: 0,
        wantedFrame: 0,
        wantedPitch: 0,
        pose: 0,
        wantedPose: 0,
        says: "",
        panels: 1,
        zoom: 1,
        x: 0,
        y: 0,
        marks: [],
        note: "",
        files: [],
        priority: "Normal",
        snapshot: null,
        compare: "beside",
        wipe: 0.5,
        preferBody: false,
        grid: false,
        spot: middle,
        face: null,
        thumb: null,
        faceRevision: "",
        reach: 0.5,
        previews: null,
      }
      return item
    })
    // A deleted file keeps its place while it still holds an unsent note.
    for (const gone of known.values()) {
      if (
        isDraft(gone) ||
        (gone === this.current && (this.turning || this.drawing))
      )
        next.push(gone)
      else {
        gone.image?.close()
        gone.live?.free()
      }
    }
    this.items = next
    if (!this.current || !next.includes(this.current))
      this.current = next[0] ?? null
    this.changed()
  }

  private needsFrame(i: Item) {
    if (this.drawing || !this.ready(i)) return false
    if (liveOf(i)) {
      if (this.turning || this.spinning) return false
      // Blood takes seconds for these, so it starts once the view has stopped moving.
      const rest = this.moved + 300 - performance.now()
      if (rest > 0) {
        clearTimeout(this.settle)
        this.settle = window.setTimeout(() => void this.render(), rest + 10)
        return false
      }
      if (i.sketch) return true
    }
    if (!i.image || i.revision !== i.source.revision) return true
    return (
      i.source.project &&
      (i.wantedFrame !== i.frame ||
        i.wantedPitch !== i.pitch ||
        i.wantedPose !== i.pose ||
        (!this.turning && !this.spinning && i.image.width !== restWidth))
    )
  }

  /** Keeps one request in flight: the open view first, then previews and faces while nothing moves. */
  private async render() {
    if (this.rendering) return
    this.rendering = true
    try {
      for (;;) {
        const i = this.current
        if (i && this.needsFrame(i)) await this.renderFrame(i)
        else if (
          this.turning ||
          this.drawing ||
          this.spinning ||
          !(await this.renderExtra())
        )
          break
      }
    } finally {
      this.rendering = false
    }
  }

  private async renderFrame(i: Item) {
    const { wantedFrame, wantedPitch, wantedPose } = i
    const { path, project } = i.source
    let next: Rendered
    try {
      next = project
        ? await host.frame(
            path,
            wantedFrame,
            wantedPitch,
            wantedPose,
            this.turning ? "drag" : this.spinning ? "play" : "rest"
          )
        : await host.still(path)
      this.problem = this.hostProblem
    } catch (e) {
      if (!this.items.includes(i)) return
      this.problem = `${path.split(/[\\/]/).pop()}: ${message(e)}`
      this.changed()
      await new Promise((done) => setTimeout(done, 1000))
      return
    }
    // A stroke that began meanwhile belongs to the picture under it.
    const late =
      liveOf(i) &&
      (this.turning ||
        this.spinning ||
        i.wantedFrame !== wantedFrame ||
        i.wantedPitch !== wantedPitch)
    if (this.drawing || late || !this.items.includes(i)) next.image.close()
    else this.show(i, next, wantedFrame, wantedPitch, wantedPose)
  }

  private async renderExtra() {
    const i = this.current
    if (i?.image && i.source.project && this.ready(i)) {
      const key = previewKey(i)
      if (i.previews?.key !== key)
        i.previews = { key, canvas: newSheet(), done: 0 }
      const { previews } = i
      if (previews.done < sheet.frames) {
        try {
          const yaw = (previews.done * 360) / sheet.frames
          const image =
            (i.pose === 0 ? i.live : null)?.draw(yaw, i.pitch) ??
            (await host.frame(i.source.path, yaw, i.pitch, i.pose, "drag"))
              .image
          drawCell(previews.canvas, previews.done, image)
          image.close()
          previews.done++
        } catch {
          // The next change starts a new sheet.
          previews.done = sheet.frames
        }
        if (previews.done === sheet.frames) this.changed()
        return true
      }
    }
    const faceless = this.items.find(
      (o) => o.faceRevision !== o.source.revision && this.ready(o)
    )
    if (!faceless) return false
    const { path, project, revision, poses, strip } = faceless.source
    try {
      const image =
        faceless.live?.draw(0, 0) ??
        (project
          ? await host.frame(path, 0, 0, 0, "play")
          : await host.still(path)
        ).image
      // Each panel of a picture of poses holds the view from ahead, then the one from the side.
      const sheet = !project && poses.length > 1
      const width = sheet
        ? image.width / poses.length / 2
        : strip
          ? Math.min(image.width, Math.floor((image.height * 5) / 8))
          : image.width
      const front = await createImageBitmap(image, 0, 0, width, image.height)
      faceless.thumb = thumbnail(front)
      // A plain picture can show anything on any background, so there is no head to look for.
      if (project || sheet || strip) Object.assign(faceless, portrait(front))
      else faceless.face = faceless.thumb
      front.close()
      image.close()
    } catch {
      // The list falls back to an initial.
    }
    faceless.faceRevision = revision
    this.changed()
    return true
  }

  private show(
    i: Item,
    next: Rendered,
    frame: number,
    pitch: number,
    pose: number,
    sketch = false
  ) {
    if (i.image) {
      if (isDraft(i) && !i.snapshot && next.revision !== i.revision) {
        i.snapshot = this.capture(i as Shown)
        i.marks = []
        if (this.mode === "draw") this.mode = "rotate"
      } else i.image.close()
    }
    let count = i.count
    const { project, poses } = i.source
    const panels = project ? 1 : Math.max(1, poses.length)
    if (panels > 1) {
      // Fewer poses than before, or a picture made anew, can leave the old choice behind.
      if (pose >= panels) i.wantedPose = pose = 0
      next.says = poses[pose].says
      count = 1
      frame = 0
    } else if (!project) {
      pose = i.wantedPose = 0
      const width = i.source.strip
        ? Math.floor((next.image.height * 5) / 8)
        : next.image.width
      count = next.image.width % width === 0 ? next.image.width / width : 1
      frame = Math.round((i.frame * count) / i.count) % count
    }
    Object.assign(i, next, { count, frame, pitch, pose, panels, sketch })
    if (!i.source.project) i.wantedFrame = frame
    this.changed()
  }

  private capture = (i: Shown): Snapshot => ({
    ...shotOf(i),
    revisionUtc: i.revisionUtc,
    frame: i.frame,
    pitch: i.pitch,
    pose: i.source.poses[i.pose]?.name ?? null,
    reference: this.reference(i)?.path ?? null,
  })

  /** The picture shown with the render, or null. */
  reference(i: Item): View | null {
    return i.compare === "off"
      ? null
      : closestView(i.views, yawOf(i), i.pitch, i.preferBody)
  }

  set(
    i: Item,
    change: Partial<Pick<Item, "priority" | "compare" | "wipe" | "preferBody">>
  ) {
    Object.assign(i, change)
    this.changed()
  }
  select(path: string) {
    this.current =
      this.items.find((i) => i.source.path === path) ?? this.current
    this.spinning = false
    this.notice = null
    if (this.current?.snapshot && this.mode === "draw") this.mode = "rotate"
    this.changed()
  }
  /** Opens the next tab, or the one before. */
  cycle(by: number) {
    if (this.items.length < 2 || this.drawing || this.turning) return
    const at = this.items.findIndex((i) => i === this.current)
    this.select(this.items[wrap(at + by, this.items.length)].source.path)
  }
  setMode(mode: Mode) {
    if (mode === "draw" && this.current?.snapshot) return
    if (mode === "draw") {
      this.spinning = false
      // Marks belong to the render.
      if (this.current?.grid) this.toggleGrid(this.current)
    }
    this.mode = mode
    this.changed()
  }
  /** Render and grid each start from the whole view, for they measure zoom from different sizes. */
  toggleGrid(i: Item) {
    i.grid = !i.grid
    if (i.grid && this.mode === "draw") this.mode = "rotate"
    this.fit(i)
  }
  moveZero(i: Item, spot: Spot) {
    i.spot = spot
    this.changed()
  }
  toggleFeedback() {
    this.feedback = !this.feedback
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
  /** Puts the character in a pose, or steps to its panel in a picture of poses. */
  strike(i: Item, pose: number) {
    if (!canPose(i)) return
    i.wantedPose = wrap(pose, i.source.poses.length)
    if (i.panels > 1) {
      i.pose = i.wantedPose
      i.says = i.source.poses[i.pose].says
    }
    this.changed()
  }
  /** Goes back to what a sent note was about. */
  revisit(i: Item, { degrees, pitch, pose }: Note) {
    this.strike(
      i,
      Math.max(
        0,
        i.source.poses.findIndex((p) => p.name === pose)
      )
    )
    this.face(i, degrees, pitch)
  }
  /** Turns to an angle in degrees and stops any spin. */
  face(i: Item, yaw: number, pitch = 0) {
    this.spinning = false
    this.turn(i, (yaw * i.count) / 360, pitch)
  }

  /** Plays the character round, one turn in eight seconds, as fast as Blood can draw it. */
  spin() {
    if (this.spinning || !this.current || !canTurn(this.current)) {
      this.spinning = false
      return this.changed()
    }
    this.spinning = true
    if (this.mode === "draw") this.mode = "rotate"
    const item = this.current
    const from = item.wantedFrame
    const began = performance.now()
    const step = (now: number) => {
      if (!this.spinning || this.current !== item || !canTurn(item)) {
        this.spinning = false
        return this.changed()
      }
      const frame = from + ((now - began) / 8000) * item.count
      const next = wrap(
        item.source.project ? Math.round(frame) : Math.floor(frame),
        item.count
      )
      if ((liveOf(item) || !this.rendering) && next !== item.wantedFrame)
        this.turn(item, next)
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
    this.changed()
  }

  zoomBy(i: Item, factor: number, fromCenterX = 0, fromCenterY = 0) {
    // A grid is drawn anew at every size, so it can go on to fractions of a millimetre.
    const zoom = Math.max(0.25, Math.min(i.grid ? 200 : 16, i.zoom * factor))
    i.x += (fromCenterX - i.x) * (1 - zoom / i.zoom)
    i.y += (fromCenterY - i.y) * (1 - zoom / i.zoom)
    i.zoom = zoom
    this.changed()
  }
  fit(i: Item) {
    i.x = i.y = 0
    i.zoom = 1
    i.spot = middle
    this.changed()
  }
  undo(i: Item) {
    if (this.drawing) return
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
    this.notice = null
    this.keepSnapshot(i)
  }
  /** An unmarked snapshot exists only for the note and its files. */
  private keepSnapshot(i: Item) {
    if (i.note === "" && !i.files.length && i.snapshot?.marks.length === 0)
      this.discardSnapshot(i)
    else this.changed()
  }
  attach(i: Item, files: File[]) {
    const same = (a: File, b: File) =>
      a.name === b.name &&
      a.size === b.size &&
      a.lastModified === b.lastModified
    const large = files.filter((f) => f.size > maxFileBytes)
    const taken: Attachment[] = []
    for (const file of files) {
      if (large.includes(file)) continue
      let entry = i.files.find((f) => same(f.file, file))
      if (!entry) {
        // Every screenshot is called image.png, so number the repeats.
        const [, stem, extension] = /^(.*?)(\.[^.]*)?$/s.exec(file.name)!
        let name = file.name
        for (let n = 2; i.files.some((f) => f.name === name); n++)
          name = `${stem} ${n}${extension ?? ""}`
        entry = {
          id: `${++this.attached}`,
          name,
          file,
          url: file.type.startsWith("image/")
            ? URL.createObjectURL(file)
            : null,
        }
        i.files.push(entry)
      }
      taken.push(entry)
    }
    this.changed()
    // As in T3 Code, files join the sentence once there is one. Before that they sit above it.
    const loose = taken.filter((f) => !i.note.includes(token(f.id)))
    if (words(i.note) && loose.length && i === this.current) this.place?.(loose)
    this.notice = large.length
      ? `Files can be up to 50 MB. Left out ${large.map((f) => f.name).join(", ")}.`
      : null
    this.changed()
  }
  /** A picture the page cannot show is listed as a plain file. */
  unreadable(f: Attachment) {
    if (f.url) URL.revokeObjectURL(f.url)
    f.url = null
    this.changed()
  }
  refuseFolders() {
    this.notice =
      "Folders can't be attached. Open the folder and drop the files inside it."
    this.changed()
  }
  detach(i: Item, files: Attachment[]) {
    i.files = i.files.filter((f) => !files.includes(f))
    for (const { id, url } of files) {
      if (url) URL.revokeObjectURL(url)
      // The space that came with it goes too.
      i.note = i.note.replaceAll(`${token(id)} `, "").replaceAll(token(id), "")
    }
    this.keepSnapshot(i)
  }

  addReference(i: Item) {
    const yaw = Math.round(yawOf(i))
    const taken = i.views.some((v) => sameDirection(v, yaw, i.pitch))
    void host.addReference(i.source.path, yaw, i.pitch, taken)
  }
  private referenceAdded(m: Extract<HostMessage, { type: "reference" }>) {
    if (m.result === "taken")
      this.notice =
        "This angle already has a picture. Replace it in the folder that just opened."
    if (m.result === "failed")
      this.notice = `Couldn't add the picture. ${m.error}`
    const item = this.items.find((i) => i.source.path === m.path)
    if (m.result === "added" && item?.compare === "off") item.compare = "beside"
    this.changed()
  }

  canSend = (i: Item) =>
    !this.sending &&
    !this.drawing &&
    !!i.image &&
    (i.snapshot !== null ||
      i.files.length > 0 ||
      i.marks.length > 0 ||
      i.note.trim() !== "")

  async send(i: Item) {
    if (!this.canSend(i)) return
    this.sending = true
    this.notice = null
    this.changed()
    // Large files take a moment, so everything sent is taken now and only that is cleared.
    const { priority, note } = i
    const files = [...i.files]
    const shot = i.snapshot ?? this.capture(i as Shown)
    const marks = [...shot.marks]
    let id = ""
    try {
      const feedback = {
        name: i.source.name,
        source: i.source.path,
        revisionUtc: shot.revisionUtc,
        priority,
        frame: shot.frame,
        frames: i.count,
        degrees: (shot.frame * 360) / i.count,
        pitch: shot.pitch,
        pose: shot.pose,
        reference:
          shot.reference && !this.broken.has(shot.reference)
            ? shot.reference
            : null,
        strokes: marks,
        png: toPng(shot),
      }
      id = await host.begin()
      const attachments: string[] = []
      const saved = new Map<string, string>()
      for (const f of files) {
        saved.set(f.id, await host.attach(id, f.name, f.file))
        attachments.push(saved.get(f.id)!)
      }
      await host.submit({
        ...feedback,
        note: written(note, saved),
        id,
        attachments,
      })
    } catch (e) {
      if (id) void host.discard(id).catch(() => {})
      this.sending = false
      this.notice = `Couldn't save your note, so it's still here. ${message(e)}`
      return this.changed()
    }
    if (i.snapshot?.marks === shot.marks) {
      i.snapshot.image.close()
      i.snapshot = null
    }
    i.marks = i.marks.filter((m) => !marks.includes(m))
    if (i.note === note) i.note = ""
    i.priority = "Normal"
    this.detach(i, files)
    if (this.mode === "draw") this.mode = "rotate"
    this.sending = false
    this.changed()
  }
}

export const store = new Store()
export function useStore() {
  useSyncExternalStore(store.subscribe, store.snapshot)
  return store
}
