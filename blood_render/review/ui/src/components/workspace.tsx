// The first Blood Review's arrangement: tabs, tools, render beside reference, angle
// readout underneath, feedback on the right. Panels dock and resize like a 3D app's.
import { useEffect, useRef, useState } from "react"
import { Popover } from "@base-ui/react/popover"
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Grid3x3,
  Hand,
  ImagePlus,
  Images,
  LayoutGrid,
  Maximize,
  MessageSquareText,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  Rotate3d,
  SquareSplitHorizontal,
  TriangleAlert,
  Undo2,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { cell, sheet } from "@/lib/draw"
import {
  canPose,
  canTurn,
  isDraft,
  store,
  useStore,
  yawOf,
  type Item,
  type Mode,
  type Shown,
} from "@/lib/store"
import { closestView, type View } from "@/lib/views"
import { Cube } from "./brand"
import { Feedback } from "./feedback"
import { Gizmo } from "./gizmo"
import { GridView } from "./grid"
import { Pictures, Wipe } from "./reference"
import { Ring } from "./ring"
import { SeekBar } from "./seek-bar"
import { Stage } from "./stage"

const panel = "flex h-full min-w-0 flex-col overflow-hidden rounded-lg bg-panel"
const gap =
  "w-1.5! bg-transparent transition-colors hover:bg-accent/50 data-[separator=active]:bg-accent"

export function PanelHeader({
  title,
  detail,
  children,
}: {
  title: string
  detail?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="flex h-9 shrink-0 items-center gap-1 pr-1 pl-3">
      <h2 className="min-w-0 flex-1 truncate text-xs font-semibold">
        {title} <span className="ml-1 font-normal text-muted">{detail}</span>
      </h2>
      {children}
    </header>
  )
}

export function Small({
  icon: Icon,
  label,
  ...props
}: { icon: LucideIcon; label: string } & React.ComponentProps<"button">) {
  return (
    <button
      aria-label={label}
      title={label}
      type="button"
      {...props}
      className={cn(
        "icon-btn size-7! text-muted hover:text-text aria-pressed:bg-accent-surface aria-pressed:text-focus",
        props.className
      )}
    >
      <Icon className="size-4" />
    </button>
  )
}

/** Every character and picture at once, for when the tabs do not fit. */
function Overview() {
  const { items, current } = useStore()
  const [open, setOpen] = useState(false)
  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Popover.Trigger
        className="flex h-9 shrink-0 items-center gap-2 rounded-lg bg-panel px-3 text-[13px] hover:bg-hover data-[popup-open]:bg-accent-surface data-[popup-open]:text-focus"
        title="Show everything at once"
      >
        <LayoutGrid className="size-4" /> All {items.length}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" className="z-50" sideOffset={6}>
          <Popover.Popup
            aria-label="All characters and pictures"
            className="grid max-h-[min(640px,var(--available-height))] w-[min(760px,calc(100vw-24px))] grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-1 overflow-y-auto rounded-lg border border-line bg-panel p-2 shadow-xl"
          >
            {items.map((i) => (
              <button
                aria-current={i === current}
                className="min-w-0 rounded-lg p-1.5 text-left text-xs text-muted hover:bg-hover hover:text-text aria-[current=true]:bg-accent-surface aria-[current=true]:text-focus"
                key={i.source.path}
                onClick={() => {
                  store.select(i.source.path)
                  setOpen(false)
                }}
                title={i.source.path}
                type="button"
              >
                <span className="grid h-32 place-items-center overflow-hidden rounded-md bg-video">
                  {i.thumb && (
                    <img
                      alt=""
                      className={cn(
                        "size-full",
                        i.source.project ? "object-cover" : "object-contain"
                      )}
                      draggable={false}
                      src={i.thumb}
                    />
                  )}
                </span>
                <span className="mt-1.5 flex items-center gap-1.5">
                  <span className="line-clamp-2 min-w-0 flex-1 wrap-anywhere">
                    {i.source.name}
                  </span>
                  {isDraft(i) && (
                    <>
                      <Ring className="size-3 shrink-0 text-mark" />
                      <span className="sr-only">, has unsent feedback</span>
                    </>
                  )}
                </span>
              </button>
            ))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function Header() {
  const { items, current, problem } = useStore()
  const row = useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = useState({ left: false, right: false })
  const path = current?.source.path
  useEffect(() => {
    const el = row.current!
    const measure = () => {
      const left = el.scrollLeft > 1
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setHidden((was) =>
        was.left === left && was.right === right ? was : { left, right }
      )
    }
    // React attaches wheel listeners as passive, and a mouse wheel only scrolls down.
    const wheel = (e: WheelEvent) => {
      if (!e.deltaY || e.ctrlKey) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    for (const tab of el.children) watch.observe(tab)
    el.addEventListener("scroll", measure)
    el.addEventListener("wheel", wheel, { passive: false })
    return () => {
      watch.disconnect()
      el.removeEventListener("scroll", measure)
      el.removeEventListener("wheel", wheel)
    }
  }, [items])
  const crowded = hidden.left || hidden.right
  useEffect(() => {
    row.current
      ?.querySelector("[aria-selected=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [path, crowded])
  return (
    <header className="flex h-13 shrink-0 items-center gap-5 pr-4 pl-3">
      <span className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold">
        <Cube className="size-7" /> Blood Review
      </span>
      <div
        aria-label="Characters"
        className="flex min-w-0 flex-1 [scrollbar-width:none] gap-1 overflow-x-auto"
        ref={row}
        role="tablist"
        style={{
          // Tabs fade out on the side where there are more.
          maskImage: `linear-gradient(to right, transparent, #000 ${hidden.left ? 32 : 0}px, #000 calc(100% - ${hidden.right ? 32 : 0}px), transparent)`,
        }}
      >
        {items.map((i) => (
          <button
            aria-selected={i === current}
            className="flex h-9 max-w-52 shrink-0 items-center gap-2 rounded-lg pr-3 pl-1.5 text-[13px] text-muted hover:bg-panel hover:text-text focus-visible:outline-offset-[-2px] aria-selected:bg-raised aria-selected:font-semibold aria-selected:text-text"
            key={i.source.path}
            onClick={() => store.select(i.source.path)}
            role="tab"
            title={i.source.path}
            type="button"
          >
            {i.face ? (
              <img
                alt=""
                className="size-6 rounded-md object-cover"
                draggable={false}
                src={i.face}
              />
            ) : (
              <span className="grid size-6 place-items-center rounded-md bg-hover text-[11px]">
                {i.source.name[0]?.toUpperCase()}
              </span>
            )}
            <span className="truncate">{i.source.name}</span>
            {isDraft(i) && (
              <>
                <Ring className="size-3 shrink-0 text-mark" />
                <span className="sr-only">, has unsent feedback</span>
              </>
            )}
          </button>
        ))}
      </div>
      {crowded && <Overview />}
      <span
        className={cn(
          "flex shrink-0 items-center gap-2 text-xs",
          problem ? "text-warning" : "text-muted"
        )}
        title="The render updates whenever the project changes"
      >
        <span
          className={cn(
            "size-2 rounded-full",
            problem ? "bg-warning" : "bg-emerald-500"
          )}
        />
        {problem ? "Waiting" : "Live"}
      </span>
    </header>
  )
}

function Tool({
  icon: Icon,
  label,
  hint,
  ...props
}: {
  icon?: LucideIcon
  label: string
  hint: string
} & React.ComponentProps<"button">) {
  return (
    <button
      title={hint}
      type="button"
      {...props}
      className={cn(
        "flex h-8 items-center gap-2 rounded-md px-2.5 text-[13px] whitespace-nowrap hover:bg-hover disabled:hover:bg-transparent aria-pressed:bg-accent-surface aria-pressed:text-focus",
        props.className
      )}
    >
      {Icon && <Icon className="size-4" />}
      <span className={Icon ? "max-[1080px]:sr-only" : ""}>{label}</span>
    </button>
  )
}

const tools = [
  {
    mode: "rotate",
    icon: Rotate3d,
    label: "Rotate",
    hint: "Drag the render to turn it (R)",
  },
  {
    mode: "pan",
    icon: Hand,
    label: "Pan",
    hint: "Drag to move, or right-drag with any tool (P)",
  },
  { mode: "draw", icon: Pencil, label: "Draw", hint: "Draw on the render (D)" },
] as const
const group = "flex items-center gap-0.5 rounded-lg bg-panel p-0.5"

function Toolbar({ item }: { item: Item }) {
  const { mode, feedback } = useStore()
  const usable: Record<Mode, boolean> = {
    rotate: canTurn(item),
    pan: true,
    draw: !item.snapshot,
  }
  return (
    <div
      aria-label="Tools"
      className="flex h-11 shrink-0 items-center gap-2 px-1.5 pb-1.5"
      role="toolbar"
    >
      <div className={group}>
        {tools.map(({ mode: value, ...t }) => (
          <Tool
            aria-pressed={mode === value}
            className={
              value === "draw"
                ? "aria-pressed:bg-mark aria-pressed:text-white"
                : ""
            }
            disabled={!usable[value]}
            key={value}
            {...t}
            onClick={() => store.setMode(value)}
          />
        ))}
      </div>
      <div className={group}>
        <Tool
          disabled={item.marks.length === 0}
          hint="Remove the last mark (Ctrl+Z)"
          icon={Undo2}
          label="Undo"
          onClick={() => store.undo(item)}
        />
      </div>
      <div className={group}>
        <Small
          className="size-8!"
          icon={Minus}
          label="Zoom out, or scroll"
          onClick={() => store.zoomBy(item, 0.8)}
        />
        <span className="w-11 text-center text-[13px] tabular-nums">
          {Math.round(item.zoom * 100)}%
        </span>
        <Small
          className="size-8!"
          icon={Plus}
          label="Zoom in, or scroll"
          onClick={() => store.zoomBy(item, 1.25)}
        />
        <Tool
          hint="Fit the whole character (F)"
          icon={Maximize}
          label="Fit"
          onClick={() => store.fit(item)}
        />
        {item.count > 1 && (
          <Tool
            disabled={!canTurn(item)}
            hint="Look from the front (Home)"
            icon={UserRound}
            label="Front"
            onClick={() => store.face(item, 0)}
          />
        )}
      </div>
      <span className="flex-1" />
      <div className={group}>
        {item.source.project && item.views.length > 0 && (
          <Tool
            aria-pressed={item.grid}
            className="text-muted aria-pressed:bg-raised aria-pressed:text-text"
            hint="Measure the picture and the model under one millimetre grid (G)"
            icon={Grid3x3}
            label="Grid"
            onClick={() => store.toggleGrid(item)}
          />
        )}
        {item.views.length > 0 ? (
          <Tool
            aria-pressed={item.compare !== "off"}
            className="text-muted aria-pressed:bg-raised aria-pressed:text-text"
            hint="Show or hide the reference picture"
            icon={Images}
            label="Reference"
            onClick={() =>
              store.set(item, {
                compare: item.compare === "off" ? "beside" : "off",
              })
            }
          />
        ) : (
          <Tool
            disabled={!item.image}
            hint="Add a reference picture for this angle"
            icon={ImagePlus}
            label="Add reference"
            onClick={() => store.addReference(item)}
          />
        )}
        <Tool
          aria-pressed={feedback}
          className="text-muted aria-pressed:bg-raised aria-pressed:text-text"
          hint="Show or hide feedback"
          icon={MessageSquareText}
          label="Feedback"
          onClick={() => store.toggleFeedback()}
        />
      </div>
    </div>
  )
}

/** Switches between a face and a body picture of the same direction. */
function OtherPicture({ item, view }: { item: Item; view: View }) {
  if (closestView(item.views, yawOf(item), item.pitch, !view.body) === view)
    return null
  return (
    <button
      className="quiet-btn"
      onClick={() => store.set(item, { preferBody: !view.body })}
      type="button"
    >
      Show {view.body ? "face" : "body"}
    </button>
  )
}

/** How to compare, which picture, add another, and close. Used by whichever panel shows it. */
function ReferenceTools({ item }: { item: Item }) {
  const view = store.reference(item)
  if (!view) return null
  return (
    <>
      <OtherPicture item={item} view={view} />
      <Small
        aria-pressed={item.compare === "beside"}
        icon={Columns2}
        label="Side by side"
        onClick={() => store.set(item, { compare: "beside" })}
      />
      <Small
        aria-pressed={item.compare === "wipe"}
        icon={SquareSplitHorizontal}
        label="Wipe across the render"
        onClick={() => store.set(item, { compare: "wipe" })}
      />
      <Small
        icon={ImagePlus}
        label="Add a picture for this angle"
        onClick={() => store.addReference(item)}
      />
      <Small
        icon={X}
        label="Close reference"
        onClick={() => store.set(item, { compare: "off" })}
      />
    </>
  )
}

/** One small frame from the sheet drawn ahead of time. */
function Preview({ item, yaw }: { item: Item; yaw: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const n = Math.round((yaw / 360) * sheet.frames) % sheet.frames
  const { previews } = item
  useEffect(() => {
    const { x, y } = cell(n)
    if (previews)
      canvas
        .current!.getContext("2d")!
        .drawImage(
          previews.canvas,
          x,
          y,
          sheet.w,
          sheet.h,
          0,
          0,
          sheet.w,
          sheet.h
        )
  }, [n, previews])
  return (
    <canvas className="block" height={sheet.h} ref={canvas} width={sheet.w} />
  )
}

const sides = [
  { title: "Front", start: 0, end: 45 },
  { title: "Right", start: 45, end: 135 },
  { title: "Back", start: 135, end: 225 },
  { title: "Left", start: 225, end: 315 },
  { title: "Front", start: 315, end: 360 },
]

/** The angle readout, with a full turn laid flat beside it. */
function Timeline({ item }: { item: Item }) {
  const { spinning } = useStore()
  const free = canTurn(item)
  const step = item.count / 360
  const marks = item.views.map((v) => ({
    at: (((v.yaw % 360) + 360) % 360) * step,
    label: `${v.label} reference`,
  }))
  return (
    <div className="mt-1.5 flex h-11 shrink-0 items-center gap-3 rounded-lg bg-panel pr-4 pl-1.5">
      <Small
        className="size-8!"
        disabled={!free}
        icon={spinning ? Pause : Play}
        label={
          spinning ? "Stop turning (space)" : "Turn all the way round (space)"
        }
        onClick={() => store.spin()}
      />
      <dl className="flex shrink-0 gap-4 text-xs tabular-nums [&_dd]:inline [&_dt]:mr-1.5 [&_dt]:inline [&_dt]:text-muted">
        <div className="w-16">
          <dt>Yaw</dt>
          <dd>{Math.round(yawOf(item) * 10) / 10}°</dd>
        </div>
        {item.source.project && (
          <div className="w-18">
            <dt>Pitch</dt>
            <dd>{item.pitch}°</dd>
          </div>
        )}
      </dl>
      <div className="min-w-0 flex-1">
        <SeekBar
          disabled={!free}
          end={item.count}
          marks={marks.filter(
            (m, n) => marks.findIndex((o) => o.at === m.at) === n
          )}
          onScrub={(on) => {
            store.turning = on
            store.changed()
          }}
          onSeek={(frame) => {
            store.spinning = false
            store.turn(item, frame)
          }}
          picture={(frame) =>
            item.previews?.done === sheet.frames && (
              <Preview item={item} yaw={frame / step} />
            )
          }
          preview={sheet}
          segments={sides.map((s) => ({
            title: s.title,
            start: s.start * step,
            end: s.end * step,
          }))}
          step={1}
          value={item.wantedFrame}
        />
      </div>
    </div>
  )
}

/** What stretches in the pose. The places are for agents, so they stay in the tooltip. */
function Strain({ item }: { item: Item }) {
  const pose = item.source.poses[item.pose]
  if (!pose || !item.says) return null
  return (
    <span title={item.says}>
      {pose.name}:{" "}
      <span className="text-text">{item.says.replace(/ \([^)]*\)/g, "")}</span>
    </span>
  )
}

/** Trial poses, which show where skin or cloth gives. */
function Poses({ item }: { item: Item }) {
  const free = canPose(item)
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    row.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [item.wantedPose])
  return (
    <div
      aria-label="Pose"
      className="mt-1.5 flex h-10 shrink-0 items-center gap-0.5 rounded-lg bg-panel px-1.5"
      role="group"
    >
      <Small
        disabled={!free}
        icon={ChevronLeft}
        label="Previous pose ([)"
        onClick={() => store.strike(item, item.wantedPose - 1)}
      />
      <Small
        disabled={!free}
        icon={ChevronRight}
        label="Next pose (])"
        onClick={() => store.strike(item, item.wantedPose + 1)}
      />
      <div
        className="ml-1 flex min-w-0 flex-1 [scrollbar-width:none] gap-0.5 overflow-x-auto"
        ref={row}
      >
        {item.source.poses.map((p, n) => (
          <button
            aria-pressed={n === item.wantedPose}
            className="h-7 shrink-0 rounded-md px-2.5 text-xs whitespace-nowrap text-muted first-letter:uppercase hover:bg-hover hover:text-text disabled:hover:bg-transparent aria-pressed:bg-accent-surface aria-pressed:text-focus"
            disabled={!free}
            key={p.name}
            onClick={() => store.strike(item, n)}
            type="button"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function Status({ item }: { item: Item }) {
  const { items, linked, problem } = useStore()
  const turns = canTurn(item)
  return (
    <footer className="flex h-8 shrink-0 items-center gap-5 px-4 text-[12px] text-muted">
      {problem ? (
        <p
          className="flex min-w-0 items-center gap-2 text-warning select-text"
          role="status"
        >
          <TriangleAlert className="size-3.5 shrink-0" />
          <span className="truncate" title={problem}>
            Can't update the render, trying again. {problem}
          </span>
        </p>
      ) : (
        <>
          {item.grid ? (
            <span>
              Click a spot to put the zero there. Turn with the timeline for
              other pictures
            </span>
          ) : (
            <>
              {turns && <span>Drag to orbit</span>}
              <span>Right-drag to pan</span>
            </>
          )}
          <span>Scroll to zoom</span>
          {items.length > 1 && <span>← → for the next picture</span>}
          {item.marks.length > 0 &&
            (item.count > 1 || item.source.poses.length > 1) && (
              <span>
                Send or undo your marks to{" "}
                {item.count > 1 ? "turn" : "change pose"} again
              </span>
            )}
        </>
      )}
      <span className="ml-auto shrink-0">
        {linked
          ? "Feedback goes to the active T3 thread"
          : "Feedback is saved to the local inbox"}
      </span>
    </footer>
  )
}

export function Workspace({ item }: { item: Item }) {
  const { feedback } = useStore()
  const view = item.image ? store.reference(item) : null
  const measured = item.grid
    ? closestView(item.views, yawOf(item), item.pitch, item.preferBody)
    : null
  const beside = view && !measured && item.compare === "beside"
  const named = (v: View) => `${v.body ? "Body, " : ""}${v.label.toLowerCase()}`
  const name = view && named(view)
  return (
    <div className="flex h-svh flex-col">
      <Header />
      <Toolbar item={item} />
      <ResizablePanelGroup
        className="min-h-0 flex-1 px-1.5"
        orientation="horizontal"
      >
        <ResizablePanel id="view" minSize="35%">
          <div className="flex h-full min-w-0 flex-col">
            <ResizablePanelGroup
              className="min-h-0 flex-1"
              orientation="horizontal"
            >
              <ResizablePanel id="render" minSize="25%">
                {measured ? (
                  <section aria-label="Grid" className={panel}>
                    <PanelHeader
                      detail={`${named(measured)} picture, model, outlines of both`}
                      title="Grid"
                    >
                      <OtherPicture item={item} view={measured} />
                      <Small
                        icon={X}
                        label="Close grid"
                        onClick={() => store.toggleGrid(item)}
                      />
                    </PanelHeader>
                    <div className="viewport studio relative min-h-0 flex-1 overflow-hidden">
                      <GridView item={item} view={measured} />
                    </div>
                  </section>
                ) : (
                  <section aria-label="Render" className={panel}>
                    <PanelHeader
                      detail={
                        <>
                          {view && item.compare === "wipe" && (
                            <>with reference, {name} </>
                          )}
                          <Strain item={item} />
                        </>
                      }
                      title="Render"
                    >
                      {item.compare === "wipe" && <ReferenceTools item={item} />}
                    </PanelHeader>
                    <div className="viewport studio relative min-h-0 flex-1 overflow-hidden">
                      {item.image && <Stage item={item as Shown} />}
                      {item.liveAsked && item.liveRevision !== null && (
                        <p className="absolute bottom-3 left-3 rounded-md bg-raised px-2 py-1 text-[12px] text-muted">
                          Updating to the newest version…
                        </p>
                      )}
                      {!item.image && item.liveAsked && (
                        <p className="absolute inset-0 grid place-items-center text-[13px] text-muted">
                          Preparing the 3D model. This is saved for next time.
                        </p>
                      )}
                      {view && item.compare === "wipe" && (
                        <Wipe item={item as Shown} view={view} />
                      )}
                      {item.source.project && <Gizmo item={item} />}
                    </div>
                  </section>
                )}
              </ResizablePanel>
              {beside && (
                <>
                  <ResizableHandle className={gap} />
                  <ResizablePanel id="reference" minSize="20%">
                    <section aria-label="Reference" className={panel}>
                      <PanelHeader detail={name} title="Reference">
                        <ReferenceTools item={item} />
                      </PanelHeader>
                      <div className="viewport studio relative min-h-0 flex-1">
                        <Pictures item={item as Shown} view={view} />
                      </div>
                    </section>
                  </ResizablePanel>
                </>
              )}
            </ResizablePanelGroup>
            {item.source.poses.length > 1 && <Poses item={item} />}
            {item.count > 1 && <Timeline item={item} />}
          </div>
        </ResizablePanel>
        {feedback && (
          <>
            <ResizableHandle className={gap} />
            <ResizablePanel
              defaultSize="25%"
              id="feedback"
              maxSize="45%"
              minSize="260px"
            >
              <Feedback item={item} />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
      <Status item={item} />
    </div>
  )
}
