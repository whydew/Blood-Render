// Adapted from StreamBridge's src/components/player/seek-bar.tsx. Time became
// an angle, and dragging turns the character at once instead of on release.
import { useState, type ReactNode } from "react"

/** A stretch of the bar with its own name, such as the character's right side. */
export type Segment = { start: number; end: number; title: string }

export function SeekBar({
  end,
  step,
  value,
  marks,
  segments,
  disabled,
  picture,
  preview,
  onSeek,
  onScrub,
}: {
  end: number
  step: number
  value: number
  marks: { at: number; label: string }[]
  segments: Segment[]
  disabled: boolean
  /** A small frame at an angle, once one is drawn. */
  picture: (value: number) => ReactNode
  preview: { w: number; h: number }
  onSeek: (value: number) => void
  /** Whether the bar is being dragged. */
  onScrub: (on: boolean) => void
}) {
  const [hover, setHover] = useState<number | null>(null)
  const [drag, setDrag] = useState(false)
  const share = (v: number) => Math.max(0, Math.min(1, v / end))
  const pct = (s: number) => `${s * 100}%`
  const point = disabled ? null : hover
  const under = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at =
      Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * end
    // Sides and references are worth landing on exactly.
    const stops = [
      ...marks.map((m) => m.at),
      ...Array.from({ length: 9 }, (_, i) => (i * end) / 8),
    ]
    return stops.find((s) => Math.abs(s - at) * (box.width / end) < 5) ?? at
  }
  const release = () => {
    if (!drag) return
    setDrag(false)
    onScrub(false)
  }
  const near =
    point === null
      ? null
      : (marks.find((m) => m.at === point)?.label ??
        segments.find((s) => point <= s.end)?.title)
  const kept = point === null ? null : picture(point)

  return (
    <div
      aria-disabled={disabled}
      aria-label="Turn"
      aria-valuemax={360}
      aria-valuemin={0}
      aria-valuenow={Math.round((value * 360) / end)}
      aria-valuetext={`${Math.round((value * 360) / end)} degrees`}
      className={`group/seek relative h-5 touch-none ${disabled ? "opacity-45" : ""}`}
      onKeyDown={(e) => {
        if (disabled || e.ctrlKey || e.altKey || e.metaKey) return
        if (e.key === "Home") onSeek(0)
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown")
          onSeek(value - step)
        else if (e.key === "ArrowRight" || e.key === "ArrowUp")
          onSeek(value + step)
        else return
        e.preventDefault()
      }}
      onLostPointerCapture={release}
      onPointerDown={(e) => {
        if (e.button !== 0 || disabled) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag(true)
        onScrub(true)
        onSeek(under(e))
      }}
      onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        const at = under(e)
        setHover(at)
        if (drag) onSeek(at)
      }}
      onPointerUp={(e) => {
        release()
        // Focus would keep the controls from fading.
        e.currentTarget.blur()
      }}
      role="slider"
      tabIndex={disabled ? -1 : 0}
    >
      {segments.map((s, i) => {
        const [s0, s1] = [share(s.start), share(s.end)]
        const local = (v: number) =>
          pct(Math.max(0, Math.min(1, (v - s0) / (s1 - s0))))
        const last = i === segments.length - 1
        const hovered =
          point !== null && share(point) >= s0 && (share(point) < s1 || last)
        return (
          <div
            className={`absolute top-1/2 -translate-y-1/2 overflow-hidden bg-text/25 transition-[height] duration-75 ${hovered ? "h-[5px]" : "h-[3px]"} ${i === 0 ? "rounded-l-full" : ""} ${last ? "rounded-r-full" : ""}`}
            key={s.start}
            style={{
              left: i === 0 ? "0%" : `calc(${pct(s0)} + 1px)`,
              right: last ? "0%" : `calc(${pct(1 - s1)} + 1px)`,
            }}
          >
            {point !== null && (
              <span
                className="absolute inset-y-0 left-0 bg-text/30"
                style={{ width: local(share(point)) }}
              />
            )}
            <span
              className="absolute inset-y-0 left-0 bg-accent"
              style={{ width: local(share(value)) }}
            />
          </div>
        )
      })}
      {marks.map((m) => (
        <span
          className="pointer-events-none absolute top-1/2 h-2.5 w-[3px] -translate-1/2 rounded-full bg-warning"
          key={m.at}
          style={{ left: pct(share(m.at)) }}
        />
      ))}
      <span
        className="pointer-events-none absolute top-1/2 size-2.5 -translate-1/2 rounded-full bg-accent group-hover/seek:size-3"
        style={{ left: pct(share(value)) }}
      />
      {point !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-full z-10 mb-1 flex -translate-x-1/2 flex-col items-center"
          style={{
            left: `clamp(${preview.w / 2}px, ${pct(share(point))}, calc(100% - ${preview.w / 2}px))`,
            width: preview.w,
          }}
        >
          {kept && (
            <div className="overflow-hidden rounded bg-video outline outline-line">
              {kept}
            </div>
          )}
          <span
            className={`rounded bg-video/85 px-1.5 py-0.5 text-xs whitespace-nowrap text-white tabular-nums ${kept ? "mt-1.5" : ""}`}
          >
            {near}{" "}
            <span className="text-white/70">
              {Math.round((point * 360) / end) % 360}°
            </span>
          </span>
        </div>
      )}
    </div>
  )
}
