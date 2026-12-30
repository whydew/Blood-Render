// The page talks to Review.cs through these requests and a few pushed messages.
export type Reference = { view: string; path: string; stamp: string }
export type Source = {
  path: string
  name: string
  project: boolean
  strip: boolean
  revision: string
  references: Reference[]
}
export type HostState = {
  type: "state"
  linked: boolean
  folder: string
  problem: string | null
  items: Source[]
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
export type Rendered = {
  image: ImageBitmap
  revision: string
  revisionUtc: string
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
const stamps = (reply: Response) => ({
  revision: reply.headers.get("X-Revision") ?? "",
  revisionUtc: reply.headers.get("X-Revision-Utc") ?? "",
})

export const host = {
  listen(fn: (message: HostMessage) => void) {
    window.chrome?.webview?.addEventListener("message", (e) => fn(e.data))
  },
  state: async () => (await ask("/state")).json() as Promise<HostState>,

  /** One Blood frame. It arrives as raw BGR24, 384 px wide while dragging and 640 px at rest. */
  async frame(
    source: string,
    yaw: number,
    pitch: number,
    drag: boolean
  ): Promise<Rendered> {
    const reply = await ask(
      `/frame?${new URLSearchParams({ source, yaw: `${yaw}`, pitch: `${pitch}`, drag: drag ? "1" : "0" })}`
    )
    const bgr = new Uint8Array(await reply.arrayBuffer())
    const size = Math.sqrt(bgr.length / 3)
    const image = new ImageData(size, size)
    for (let i = 0, p = 0; i < bgr.length; i += 3, p += 4) {
      image.data[p] = bgr[i + 2]
      image.data[p + 1] = bgr[i + 1]
      image.data[p + 2] = bgr[i]
      image.data[p + 3] = 255
    }
    return { image: await createImageBitmap(image), ...stamps(reply) }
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
  submit: async (feedback: object) =>
    (await (await ask("/submit", feedback)).json()).path as string,
  notify: (path: string, priority: string) =>
    ask("/notify", { path, priority }),
  guard: (on: boolean) => ask("/guard", { on }),
  close: () => ask("/close", {}),
}
