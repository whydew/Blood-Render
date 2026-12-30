import { useEffect, useRef, useState } from "react"

import {
  drawBackdrop,
  drawShot,
  shotWidth,
  type Box,
  type Point,
} from "@/lib/draw"
import {
  canTurn,
  shotOf,
  store,
  useStore,
  type Item,
  type Mode,
} from "@/lib/store"
import { cn } from "cn"

type Drag = {
  mode: Mode
  x: number
  y: number
  item: Item
  from: { x: number; y: number; frame: number; pitch: number }
}

const cursors = {
  rotate: "cursor-grab active:cursor-grabbing",
  pan: "cursor-move",
  draw: "cursor-crosshair",
}

function place(item: Item & { image: ImageBitmap }, w: number, h: number): Box {
  const width = shotWidth(shotOf(item))
  const scale = Math.min(w / width, h / item.image.height) * item.zoom
  const box = { w: width * scale, h: item.image.height * scale }
  return { ...box, x: (w - box.w) / 2 + item.x, y: (h - box.h) / 2 + item.y }
}

/** The render, with orbit, pan, zoom and freehand marks. */
export function Stage({ item }: { item: Item & { image: ImageBitmap } }) {
  const { mode } = useStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<Drag | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = canvas.current!
    const watch = new ResizeObserver(() =>
      setSize({ w: el.clientWidth, h: el.clientHeight })
    )
    watch.observe(el)
    // React attaches wheel listeners as passive, which cannot stop the page from scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      if (store.current)
        store.zoomBy(
          store.current,
          1.15 ** (-e.deltaY / 100),
          e.clientX - r.x - r.width / 2,
          e.clientY - r.y - r.height / 2
        )
    }
    el.addEventListener("wheel", wheel, { passive: false })
    return () => {
      watch.disconnect()
      el.removeEventListener("wheel", wheel)
    }
  }, [])

  // The item is mutable, so this repaints after every store change.
  useEffect(() => {
    const el = canvas.current!
    if (!size.w || !size.h) return
    const dpr = window.devicePixelRatio
    const [w, h] = [Math.round(size.w * dpr), Math.round(size.h * dpr)]
    if (el.width !== w) el.width = w
    if (el.height !== h) el.height = h
    const g = el.getContext("2d")!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, size.w, size.h)
    const box = place(item, size.w, size.h)
    if (item.source.project) drawBackdrop(g, item.image, box, size.w, size.h)
    drawShot(g, shotOf(item), box)
  })

  const toPixel = (e: { clientX: number; clientY: number }): Point => {
    const r = canvas.current!.getBoundingClientRect()
    const box = place(item, r.width, r.height)
    const width = shotWidth(shotOf(item))
    const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n))
    return [
      clamp(((e.clientX - r.x - box.x) * width) / box.w, width),
      clamp(
        ((e.clientY - r.y - box.y) * item.image.height) / box.h,
        item.image.height
      ),
    ]
  }

  const down = (e: React.PointerEvent) => {
    if (drag.current) return
    let to: Mode = e.button === 0 ? mode : "pan"
    if (to === "rotate" && !canTurn(item)) to = "pan"
    if (to === "draw") {
      const r = canvas.current!.getBoundingClientRect()
      const box = place(item, r.width, r.height)
      const [x, y] = [e.clientX - r.x - box.x, e.clientY - r.y - box.y]
      if (item.snapshot || x < 0 || y < 0 || x > box.w || y > box.h) return
      item.marks.push([toPixel(e)])
      store.drawing = true
    }
    if (to === "rotate") store.turning = true
    canvas.current!.setPointerCapture(e.pointerId)
    drag.current = {
      mode: to,
      x: e.clientX,
      y: e.clientY,
      item,
      from: {
        x: item.x,
        y: item.y,
        frame: item.wantedFrame,
        pitch: item.wantedPitch,
      },
    }
    store.changed()
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]
    if (d.mode === "pan") {
      d.item.x = d.from.x + dx
      d.item.y = d.from.y + dy
    } else if (d.mode === "rotate") {
      if (d.item.source.project)
        store.turn(d.item, d.from.frame + dx / 2, d.from.pitch - dy / 2)
      else store.turn(d.item, d.from.frame + Math.trunc(dx / 14))
      return
    } else {
      const stroke = d.item.marks[d.item.marks.length - 1]
      for (const p of e.nativeEvent.getCoalescedEvents())
        stroke.push(toPixel(p))
    }
    store.changed()
  }
  const up = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (d.mode === "draw" && d.item.marks[d.item.marks.length - 1].length < 2)
      d.item.marks.pop()
    store.turning = store.drawing = false
    store.changed()
  }

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={`Render of ${item.source.name}`}
      className={cn(
        "absolute inset-0 size-full touch-none",
        cursors[mode === "rotate" && !canTurn(item) ? "pan" : mode]
      )}
      onPointerDown={down}
      onPointerMove={move}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
    />
  )
}

/** The earlier picture that an unsent draft belongs to. */
export function SnapshotInset({ item }: { item: Item }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const shot = item.snapshot!
  const scale = 132 / Math.max(shotWidth(shot), shot.image.height)
  const [w, h] = [shotWidth(shot) * scale, shot.image.height * scale]
  useEffect(() => {
    const el = canvas.current!
    const dpr = window.devicePixelRatio
    el.width = w * dpr
    el.height = h * dpr
    const g = el.getContext("2d")!
    g.scale(dpr, dpr)
    drawShot(g, shot, { x: 0, y: 0, w, h }, 0.5)
  }, [shot, w, h])
  return (
    <canvas
      ref={canvas}
      style={{ width: w, height: h }}
      className="block rounded-md"
    />
  )
}
