import { useRef } from "react"

import { host } from "@/lib/host"
import { store, type Shown } from "@/lib/store"
import type { View } from "@/lib/views"
import { place, useSize } from "./stage"

/** Every picture stays loaded, so the match never flickers while the camera turns. Each one
    sits in the same box as the render, so size, pan and zoom always agree between the two. */
export function Pictures({ item, view }: { item: Shown; view: View }) {
  const area = useRef<HTMLDivElement>(null)
  const size = useSize(area)
  const box = place(item, size.w, size.h)
  return (
    <div className="absolute inset-0 overflow-hidden" ref={area}>
      {item.views.map((v) => (
        <img
          alt={`${v.label} reference`}
          className="absolute max-w-none object-contain"
          draggable={false}
          hidden={v !== view}
          key={v.path + v.stamp}
          onError={() => {
            store.broken.add(v.path)
            store.changed()
          }}
          src={host.picture(v)}
          style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
        />
      ))}
      {store.broken.has(view.path) && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center">
          Can't open {view.path.split(/[\\/]/).pop()}
        </p>
      )}
    </div>
  )
}

/** The reference laid over the render, with a divider to drag across the two. */
export function Wipe({ item, view }: { item: Shown; view: View }) {
  const area = useRef<HTMLElement>(null)
  const at = `${item.wipe * 100}%`
  const move = (wipe: number) =>
    store.set(item, { wipe: Math.max(0, Math.min(1, wipe)) })
  return (
    <section
      aria-label="Reference"
      className="pointer-events-none absolute inset-0"
      ref={area}
    >
      <div
        className="studio absolute inset-0"
        style={{ clipPath: `inset(0 0 0 ${at})` }}
      >
        <Pictures item={item} view={view} />
      </div>
      <div
        aria-label="Compare divider"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(item.wipe * 100)}
        className="pointer-events-auto absolute inset-y-0 w-6 -translate-x-1/2 cursor-ew-resize touch-none focus-visible:outline-offset-[-2px]"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(item.wipe - 0.02)
          else if (e.key === "ArrowRight") move(item.wipe + 0.02)
          else return
          e.preventDefault()
        }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const box = area.current!.getBoundingClientRect()
          move((e.clientX - box.x) / box.width)
        }}
        role="slider"
        style={{ left: at }}
        tabIndex={0}
      >
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_rgb(0_0_0/60%)]" />
        <span className="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center gap-1.5 rounded-full bg-white shadow-md">
          <span className="border-y-4 border-r-5 border-y-transparent border-r-black" />
          <span className="border-y-4 border-l-5 border-y-transparent border-l-black" />
        </span>
      </div>
    </section>
  )
}
