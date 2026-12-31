// The page talks to Review.cs through these requests and a few pushed messages.
export type Reference = { view: string; path: string; stamp: string }
/** `says` is what stretches in it. A project's poses are measured when shown, so theirs is empty here. */
export type Pose = { name: string; says: string }
export type Source = {
  path: string
  name: string
  project: boolean
  strip: boolean
  /** Poses to step through, the first at rest. A picture has one panel for each. */
  poses: Pose[]
  revision: string
  changedUtc: string
  references: Reference[]
}
/** Feedback already sent. `done` means the agent moved it to inbox/addressed. */
export type Note = {
  id: string
  done: boolean
  /** Null once T3 has the note. `busy` and `asking` hold it until the thread is free. */
  delivery: "sending" | "busy" | "asking" | "failed" | null
  source: string
  priority: string
  text: string
  createdUtc: string
  degrees: number
  pitch: number
  /** The pose on show. Null in notes from before there were poses, and for plain pictures. */
  pose: string | null
  marks: number
  /** Left, top, right and bottom of the marks, in picture pixels. */
  around: [number, number, number, number] | null
  files: { name: string; picture: boolean }[]
}
export type HostState = {
  type: "state"
  linked: boolean
  folder: string
  problem: string | null
  items: Source[]
  notes: Note[]
}
export type HostMessage =
  | HostState
  | { type: "close" }
  | {
      type: "reference"
      path: string
      result: "added" | "taken" | "cancelled" | "failed"
      error: string | null
    }
/** Small and quick while dragging, middling while spinning, sharp at rest. */
export type Pace = "drag" | "play" | "rest"
export const restWidth = 1280
export type Rendered = {
  image: ImageBitmap
  revision: string
  revisionUtc: string
  /** What stretches in the pose. */
  says: string
}

/** Where the grid's zero is: a point of the model, or "-" for the middle of the picture, and
    millimetres to move from there as the picture sees it. */
export type Spot = { at: string; right: number; up: number }
export type Grid = {
  image: ImageData
  /** Width of one of the three panels, and what lies between them. */
  panel: number
  gap: number
  /** Millimetres across a panel. */
  across: number
  at: string
  /** How the picture's scale is known. */
  scale: string
}

type Webview = {
  addEventListener(
    type: "message",
    fn: (e: { data: HostMessage }) => void
  ): void
}
declare global {
  interface Window {
    chrome?: { webview?: Webview }
  }
}

async function ask(url: string, body?: unknown) {
  const reply = await fetch(
    url,
    body === undefined
      ? undefined
      : { method: "POST", body: JSON.stringify(body) }
  )
  if (!reply.ok) throw new Error(await reply.text())
  return reply
}
/** Blood's raw BGR24. */
function pixels(bgr: Uint8Array, width: number) {
  const image = new ImageData(width, bgr.length / 3 / width)
  for (let i = 0, p = 0; i < bgr.length; i += 3, p += 4) {
    image.data[p] = bgr[i + 2]
    image.data[p + 1] = bgr[i + 1]
    image.data[p + 2] = bgr[i]
    image.data[p + 3] = 255
  }
  return image
}
const stamps = (reply: Response) => ({
  revision: reply.headers.get("X-Revision") ?? "",
  revisionUtc: reply.headers.get("X-Revision-Utc") ?? "",
  says: decodeURIComponent(reply.headers.get("X-Says") ?? ""),
})

export const host = {
  listen(fn: (message: HostMessage) => void) {
    window.chrome?.webview?.addEventListener("message", (e) => fn(e.data))
  },
  state: async () => (await ask("/state")).json() as Promise<HostState>,

  /** One Blood frame, as raw BGR24. */
  async frame(
    source: string,
    yaw: number,
    pitch: number,
    pose: number,
    pace: Pace
  ): Promise<Rendered> {
    const reply = await ask(
      `/frame?${new URLSearchParams({ source, yaw: `${yaw}`, pitch: `${pitch}`, pose: `${pose}`, pace })}`
    )
    const bgr = new Uint8Array(await reply.arrayBuffer())
    const image = pixels(bgr, Math.sqrt(bgr.length / 3))
    return { image: await createImageBitmap(image), ...stamps(reply) }
  },
  /**
   * The character for the graphics card. `kept` answers at once with what was
   * saved last time, which can be older than the project. Without it the answer is up to date and can take a while.
   */
  async live(source: string, kept: boolean) {
    const reply = await ask(
      `/live?${new URLSearchParams({ source, kept: kept ? "1" : "" })}`
    )
    return { data: await reply.arrayBuffer(), ...stamps(reply) }
  },
  /** One picture and the model under the same millimetre grid. */
  async grid(
    source: string,
    { view, path }: Reference,
    want: Spot & { width: number; height: number; zoom: number }
  ): Promise<Grid> {
    const { width, height, zoom, right, up, at } = want
    const reply = await ask(
      `/grid?${new URLSearchParams({ source, view, path, width: `${width}`, height: `${height}`, zoom: zoom.toFixed(4), right: right.toFixed(3), up: up.toFixed(3), at })}`
    )
    const about = JSON.parse(reply.headers.get("X-Grid")!)
    const bgr = new Uint8Array(await reply.arrayBuffer())
    return { ...about, image: pixels(bgr, about.width) }
  },
  async still(source: string): Promise<Rendered> {
    const reply = await ask(`/still?${new URLSearchParams({ source })}`)
    return {
      image: await createImageBitmap(await reply.blob()),
      ...stamps(reply),
    }
  },
  picture: (r: Reference) =>
    `/picture?${new URLSearchParams({ path: r.path, v: r.stamp })}`,
  /** Opens the Windows file dialog. The answer arrives as a "reference" message. */
  addReference: (source: string, yaw: number, pitch: number, taken: boolean) =>
    ask("/reference", { source, yaw, pitch, taken }),
  /** Starts a note and returns its id. Files go up next, then submit writes the note itself. */
  begin: async () => (await (await ask("/begin", {})).json()).id as string,
  /** Returns the name the file was saved under. */
  async attach(id: string, name: string, file: File): Promise<string> {
    const body = await file.arrayBuffer().catch(() => {
      throw new Error(
        `${name} can't be read any more. Remove it, or drop it again.`
      )
    })
    const reply = await fetch(`/attach?${new URLSearchParams({ id, name })}`, {
      method: "POST",
      body,
    })
    if (!reply.ok) throw new Error(await reply.text())
    return (await reply.json()).name
  },
  discard: (id: string) => ask("/discard", { id }),
  attachment: (id: string, name: string) =>
    `/attachment?${new URLSearchParams({ id, name })}`,
  submit: async (feedback: object) =>
    (await (await ask("/submit", feedback)).json()).id as string,
  /** Notes are sent by themselves. This tries a failed one again now. */
  notify: () => ask("/notify", {}),
  notePicture: (id: string) => `/note?${new URLSearchParams({ id })}`,
  guard: (on: boolean) => ask("/guard", { on }),
  close: () => ask("/close", {}),
}
