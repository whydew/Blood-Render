import { wall } from "./live"

export type Point = [number, number]
export type Box = { x: number; y: number; w: number; h: number }
/** A turntable strip holds several columns, one per angle. Every other picture has one. */
export type Shot = {
  image: ImageBitmap
  column: number
  columns: number
  marks: Point[][]
}

export const shotWidth = (s: Shot) => s.image.width / s.columns

function trace(
  g: CanvasRenderingContext2D,
  line: Point[],
  box: Box,
  scale: number
) {
  const at = ([x, y]: Point): Point => [box.x + x * scale, box.y + y * scale]
  g.beginPath()
  g.moveTo(...at(line[0]))
  for (let i = 1; i < line.length - 1; i++) {
    const a = at(line[i])
    const b = at(line[i + 1])
    g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
  }
  g.lineTo(...at(line[line.length - 1]))
  g.stroke()
}

/** Draws one frame and its marks. The screen and the saved PNG both use this. */
export function drawShot(
  g: CanvasRenderingContext2D,
  shot: Shot,
  box: Box,
  pen = 1
) {
  const width = shotWidth(shot)
  g.imageSmoothingQuality = "high"
  g.drawImage(
    shot.image,
    shot.column * width,
    0,
    width,
    shot.image.height,
    box.x,
    box.y,
    box.w,
    box.h
  )
  g.lineCap = g.lineJoin = "round"
  // A white casing keeps the red legible on skin, red cloth and dark hair alike.
  for (const [color, size] of [
    ["#ffffff", 7],
    ["#d81f28", 4],
  ] as const) {
    g.strokeStyle = color
    g.lineWidth = size * pen
    for (const line of shot.marks)
      if (line.length > 1) trace(g, line, box, box.w / width)
  }
}

const probe = document.createElement("canvas").getContext("2d", {
  willReadFrequently: true,
})!

/** Continues Blood's studio backdrop to the edges of the stage. The saved frame is not changed.
    A character may reach the sides of the picture, so only its top corner is taken from it. */
export function drawBackdrop(
  g: CanvasRenderingContext2D,
  image: ImageBitmap,
  box: Box,
  w: number,
  h: number
) {
  probe.drawImage(image, 0, 0, 1, 1, 0, 0, 1, 1)
  const corner = [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3)
  const css = (c: number[]) => `rgb(${c.map(Math.round).join()})`
  const bytes = (row: number) => wall[row].map((c) => c * 255)
  if (bytes(0).every((c, i) => Math.abs(c - corner[i]) < 4)) {
    const shade = g.createLinearGradient(0, box.y, 0, box.y + box.h)
    for (let i = 0; i <= 8; i++)
      shade.addColorStop(
        i / 8,
        css(bytes(Math.round(((wall.length - 1) * i) / 8)))
      )
    g.fillStyle = shade
  } else g.fillStyle = css(corner)
  g.fillRect(0, 0, w, h)
}

export function toPng(shot: Shot) {
  const canvas = document.createElement("canvas")
  canvas.width = shotWidth(shot)
  canvas.height = shot.image.height
  drawShot(
    canvas.getContext("2d")!,
    shot,
    {
      x: 0,
      y: 0,
      w: canvas.width,
      h: canvas.height,
    },
    canvas.height / 640
  )
  return canvas.toDataURL("image/png").split(",")[1]
}

/** The whole picture, small. */
export function thumbnail(image: ImageBitmap): string {
  const scale = Math.min(1, 256 / Math.max(image.width, image.height))
  const out = document.createElement("canvas")
  out.width = Math.max(1, Math.round(image.width * scale))
  out.height = Math.max(1, Math.round(image.height * scale))
  const g = out.getContext("2d")!
  g.imageSmoothingQuality = "high"
  g.drawImage(image, 0, 0, out.width, out.height)
  return out.toDataURL("image/jpeg", 0.85)
}

/** Finds the character against the plain backdrop: a square around the head, and how wide a
    window it needs around the middle of the frame. */
export function portrait(image: ImageBitmap): { face: string; reach: number } {
  const { width: w, height: h } = image
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext("2d", { willReadFrequently: true })!
  g.drawImage(image, 0, 0)
  const { data } = g.getImageData(0, 0, w, h)
  const differs = (x: number, y: number) => {
    const [p, edge] = [(y * w + x) * 4, y * w * 4]
    return (
      Math.abs(data[p] - data[edge]) +
        Math.abs(data[p + 1] - data[edge + 1]) +
        Math.abs(data[p + 2] - data[edge + 2]) >
      36
    )
  }
  const solid = (y: number) => {
    let n = 0
    for (let x = 0; x < w; x++) if (differs(x, y)) n++
    return n > w / 100
  }
  let top = 0
  while (top < h && !solid(top)) top++
  let bottom = h - 1
  while (bottom > top && !solid(bottom)) bottom--
  let reach = 0
  for (let py = top; py <= bottom; py++)
    for (let px = 0; px < w; px++)
      if (differs(px, py)) reach = Math.max(reach, Math.abs(px * 2 - w) / w)
  let [x, y, size] = [0, 0, Math.min(w, h)]
  if (bottom - top > h / 8) {
    size = (bottom - top) * 0.2
    let [sum, n] = [0, 0]
    for (let py = top; py < top + size * 0.6; py++)
      for (let px = 0; px < w; px++)
        if (differs(px, py)) {
          sum += px
          n++
        }
    x = sum / n - size / 2
    y = top - size * 0.12
  }
  const out = document.createElement("canvas")
  out.width = out.height = 96
  const o = out.getContext("2d")!
  o.imageSmoothingQuality = "high"
  o.drawImage(image, x, y, size, size, 0, 0, 96, 96)
  return {
    face: out.toDataURL("image/jpeg", 0.9),
    reach: Math.min(1, reach + 0.06),
  }
}

/** Small frames of a full turn, tiled on one sheet for the turn bar's previews. */
export const sheet = { frames: 24, columns: 8, w: 126, h: 168 }
export const newSheet = () => {
  const canvas = document.createElement("canvas")
  canvas.width = sheet.columns * sheet.w
  canvas.height = Math.ceil(sheet.frames / sheet.columns) * sheet.h
  return canvas
}
export const cell = (n: number) => ({
  x: (n % sheet.columns) * sheet.w,
  y: Math.floor(n / sheet.columns) * sheet.h,
})
export function drawCell(
  canvas: HTMLCanvasElement,
  n: number,
  image: ImageBitmap
) {
  const { x, y } = cell(n)
  const width = (image.height * sheet.w) / sheet.h
  const g = canvas.getContext("2d")!
  g.imageSmoothingQuality = "high"
  g.drawImage(
    image,
    (image.width - width) / 2,
    0,
    width,
    image.height,
    x,
    y,
    sheet.w,
    sheet.h
  )
}

/** The part of a picture worth showing small: around the marks, or the whole height. */
export function closeUp(
  around: number[] | null,
  width: number,
  height: number,
  ratio: number
): Box {
  const [x0, y0, x1, y1] = around ?? [0, 0, width, height]
  const h = around
    ? Math.min(
        height,
        Math.max(height * 0.3, (y1 - y0) * 1.7, ((x1 - x0) * 1.7) / ratio)
      )
    : height
  const w = h * ratio
  const keep = (at: number, room: number) =>
    room < 0 ? room / 2 : Math.max(0, Math.min(room, at))
  return {
    x: keep((x0 + x1 - w) / 2, width - w),
    y: keep((y0 + y1 - h) / 2, height - h),
    w,
    h,
  }
}
export function aroundMarks(marks: Point[][]) {
  const points = marks.flat()
  if (!points.length) return null
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])]
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}
