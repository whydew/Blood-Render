import type { Reference } from "./host"

/** A reference picture and the camera direction it was drawn or taken from. */
export type View = Reference & {
  label: string
  body: boolean
  yaw: number
  pitch: number
}

const rad = Math.PI / 180
const named: Record<string, [number, number]> = {
  front: [0, 0],
  right: [90, 0],
  back: [180, 0],
  left: [270, 0],
  top: [0, 90],
  bottom: [0, -90],
}

/** Reads "front", "body_side", "three" or "45_20". Returns null for any other name. */
export function parseView(reference: Reference): View | null {
  let name = reference.view.toLowerCase()
  const body = name === "body" || name.startsWith("body_")
  if (body) name = name === "body" ? "front" : name.slice(5)
  if (name === "side") name = "right"
  if (name === "three") name = "45_0"
  if (name in named) {
    const [yaw, pitch] = named[name]
    return {
      ...reference,
      body,
      yaw,
      pitch,
      label: name[0].toUpperCase() + name.slice(1),
    }
  }
  const angles = /^([+-]?\d+)_([+-]?\d+)$/.exec(name)
  if (!angles) return null
  const yaw = Number(angles[1])
  const pitch = Number(angles[2])
  return {
    ...reference,
    body,
    yaw,
    pitch,
    label: pitch === 0 ? `${yaw}°` : `${yaw}°, pitch ${pitch}°`,
  }
}

/** Cosine between a view and the camera: 1 when they look from the same direction. */
const facing = (view: View, yaw: number, pitch: number) =>
  Math.sin(pitch * rad) * Math.sin(view.pitch * rad) +
  Math.cos(pitch * rad) *
    Math.cos(view.pitch * rad) *
    Math.cos((yaw - view.yaw) * rad)

export const sameDirection = (view: View, yaw: number, pitch: number) =>
  facing(view, yaw, pitch) > 1 - 1e-10

/** The view nearest the camera, including paths over either pole. Ties go to the wanted kind. */
export function closestView(
  views: View[],
  yaw: number,
  pitch: number,
  body: boolean
): View | null {
  let best = -2
  let match: View | null = null
  for (const view of views) {
    const score = facing(view, yaw, pitch)
    const tie =
      Math.abs(score - best) < 1e-10 &&
      match?.body !== body &&
      view.body === body
    if (score > best + 1e-10 || tie) {
      best = score
      match = view
    }
  }
  return match
}
