import { useRef } from "react"

import { canTurn, store, yawOf, type Item } from "@/lib/store"

const rad = Math.PI / 180
const axes = [
  {
    name: "X",
    color: "#ff8da4",
    ends: { 1: ["Right", 90, 0], [-1]: ["Left", 270, 0] },
  },
  {
    name: "Y",
    color: "#78e8c2",
    ends: { 1: ["Front", 0, 0], [-1]: ["Back", 180, 0] },
  },
  {
    name: "Z",
    color: "#a0bbff",
    ends: { 1: ["Top", 0, 90], [-1]: ["Bottom", 0, -90] },
  },
] as const

/** The view compass. Drag it to orbit, or click an end to look from there. */
export function Gizmo({ item }: { item: Item }) {
  const drag = useRef<{
    x: number
    y: number
    frame: number
    pitch: number
    end: string | undefined
    moved: boolean
  } | null>(null)
  const free = canTurn(item)
  const [yaw, pitch] = [yawOf(item) * rad, item.pitch * rad]
  const [c, s, p, q] = [
    Math.cos(yaw),
    Math.sin(yaw),
    Math.sin(pitch),
    Math.cos(pitch),
  ]
  // Each positive axis on screen: right, down, and toward the viewer.
  const at = [
    [-c, s * p, s * q],
    [s, c * p, c * q],
    [0, -q, p],
  ]
  const ends = axes
    .flatMap((axis, n) =>
      ([1, -1] as const).map((sign) => ({
        axis,
        sign,
        x: at[n][0] * sign * 32,
        y: at[n][1] * sign * 32,
        z: at[n][2] * sign,
      }))
    )
    .sort((a, b) => a.z - b.z)

  return (
    <svg
      aria-label="View compass"
      className={`group/gizmo absolute top-2 right-2 size-24 touch-none ${free ? "" : "opacity-40"}`}
      onLostPointerCapture={() => {
        const d = drag.current
        drag.current = null
        store.turning = false
        if (d && !d.moved && d.end) {
          const [, y, up] = d.end.split(" ")
          store.face(item, Number(y), Number(up))
        } else store.changed()
      }}
      onPointerDown={(e) => {
        if (!free || e.button !== 0) return
        const end = (e.target as Element).closest<SVGElement>("[data-view]")
          ?.dataset.view
        e.currentTarget.setPointerCapture(e.pointerId)
        store.spinning = false
        drag.current = {
          x: e.clientX,
          y: e.clientY,
          frame: item.wantedFrame,
          pitch: item.wantedPitch,
          end,
          moved: false,
        }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]
        if (!d.moved && Math.hypot(dx, dy) < 4) return
        d.moved = store.turning = true
        store.turn(item, d.frame + (dx * item.count) / 360, d.pitch - dy)
      }}
      role="group"
      viewBox="-48 -48 96 96"
    >
      <circle
        className="fill-white/0 transition-colors group-hover/gizmo:fill-white/12"
        r="47"
      />
      {ends.map(({ axis, sign, x, y, z }) => {
        const [name, viewYaw, viewPitch] = axis.ends[sign]
        const front = sign === 1
        return (
          <g
            data-view={`${name} ${viewYaw} ${viewPitch}`}
            key={axis.name + sign}
            opacity={0.6 + 0.4 * ((z + 1) / 2)}
          >
            <title>{`${name} view`}</title>
            {front && (
              <line stroke={axis.color} strokeWidth="2.5" x2={x} y2={y} />
            )}
            <circle
              cx={x}
              cy={y}
              fill={front ? axis.color : "#26262a"}
              r={front ? 9.5 : 7}
              stroke={axis.color}
              strokeWidth={front ? 0 : 1.75}
            />
            {front && (
              <text
                dominantBaseline="central"
                fill="#17171a"
                fontSize="12"
                fontWeight="700"
                textAnchor="middle"
                x={x}
                y={y}
              >
                {axis.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
