import { useEffect, useRef, useState } from "react"

import { host, type Grid } from "@/lib/host"
import { store, type Item } from "@/lib/store"
import type { View } from "@/lib/views"
import { useSize } from "./stage"

/** The picture, the model and both outlines under one millimetre grid. Blood draws all of it.
    A click moves the zero to that spot, and scrolling zooms on the zero. */
export function GridView({ item, view }: { item: Item; view: View }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const size = useSize(canvas)
  const [grid, setGrid] = useState<Grid | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  // Only the newest request waits while Blood draws.
  const next = useRef<(() => Promise<void>) | null>(null)
  const busy = useRef(false)

  const { zoom, spot } = item
  const { path } = item.source
  const { revision } = item.source
  useEffect(() => {
    if (!size.w || !size.h) return
    let stale = false
    next.current = async () => {
      const dpr = window.devicePixelRatio
      try {
        const got = await host.grid(path, view, {
          width: Math.floor((size.w * dpr - 16) / 3),
          height: Math.floor(size.h * dpr),
          zoom,
          ...spot,
        })
        if (stale) return
        setGrid(got)
        setProblem(null)
      } catch (e) {
        if (!stale) setProblem(e instanceof Error ? e.message : String(e))
      }
    }
    void (async () => {
      if (busy.current) return
      busy.current = true
      while (next.current) {
        const run = next.current
        next.current = null
        await run()
      }
      busy.current = false
    })()
    return () => {
      stale = true
    }
  }, [path, revision, view.path, view.stamp, view.view, size, zoom, spot]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = canvas.current!
    if (!grid) return
    el.width = grid.image.width
    el.height = grid.image.height
    el.getContext("2d")!.putImageData(grid.image, 0, 0)
  }, [grid])

  useEffect(() => {
    const el = canvas.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (store.current) store.zoomBy(store.current, 1.15 ** (-e.deltaY / 100))
    }
    el.addEventListener("wheel", wheel, { passive: false })
    return () => el.removeEventListener("wheel", wheel)
  }, [])

  const click = (e: React.MouseEvent) => {
    if (!grid) return
    const box = canvas.current!.getBoundingClientRect()
    const x = ((e.clientX - box.x) / box.width) * grid.image.width
    const y = ((e.clientY - box.y) / box.height) * grid.image.height
    const inPanel = x % (grid.panel + grid.gap)
    if (inPanel > grid.panel) return
    const mm = grid.across / grid.panel
    store.moveZero(item, {
      at: grid.at,
      right: (inPanel - grid.panel / 2) * mm,
      up: (grid.image.height / 2 - y) * mm,
    })
  }
  return (
    <>
      <canvas
        aria-label={`Millimetre grid over the ${view.label.toLowerCase()} picture and the model${grid ? `, ${grid.scale}` : ""}`}
        className="absolute inset-0 size-full cursor-crosshair"
        onClick={click}
        ref={canvas}
        role="img"
      />
      {!grid && !problem && (
        <p className="absolute inset-0 grid place-items-center" role="status">
          Drawing the grid
        </p>
      )}
      {problem && (
        <p className="absolute inset-0 grid place-items-center bg-panel p-6 text-center">
          No grid for this picture. {problem}
        </p>
      )}
    </>
  )
}
