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

/** Continues Blood's studio backdrop to the edges of the stage. The saved frame is not changed. */
export function drawBackdrop(
  g: CanvasRenderingContext2D,
  image: ImageBitmap,
  box: Box,
  w: number,
  h: number
) {
  const { height } = image
  g.imageSmoothingEnabled = false
  if (box.y > 0) g.drawImage(image, 0, 0, 1, 1, 0, 0, w, Math.ceil(box.y))
  if (box.y + box.h < h)
    g.drawImage(image, 0, height - 1, 1, 1, 0, Math.floor(box.y + box.h), w, h)
  g.drawImage(image, 0, 0, 1, height, 0, box.y, w, box.h)
  g.imageSmoothingEnabled = true
}

export function toPng(shot: Shot) {
  const canvas = document.createElement("canvas")
  canvas.width = shotWidth(shot)
  canvas.height = shot.image.height
  drawShot(canvas.getContext("2d")!, shot, {
    x: 0,
    y: 0,
    w: canvas.width,
    h: canvas.height,
  })
  return canvas.toDataURL("image/png").split(",")[1]
}
