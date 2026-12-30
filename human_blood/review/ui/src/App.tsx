import { useEffect } from "react"
import {
  Hand,
  ImagePlus,
  Maximize,
  Minus,
  Pencil,
  Plus,
  Rotate3d,
  TriangleAlert,
  Undo2,
  X,
} from "lucide-react"

import { NotePanel } from "@/components/note"
import { Ring } from "@/components/ring"
import { SnapshotInset, Stage } from "@/components/stage"
import { Turntable } from "@/components/turntable"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import { Toaster } from "@/components/ui/sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { host } from "@/lib/host"
import {
  canTurn,
  isDraft,
  store,
  useStore,
  yawOf,
  type Item,
  type Mode,
} from "@/lib/store"
import { cn } from "cn"
import { closestView } from "@/lib/views"

const modes = [
  {
    value: "rotate",
    label: "Rotate",
    icon: Rotate3d,
    key: "R",
    hint: "Drag to turn (R)",
  },
  {
    value: "pan",
    label: "Pan",
    icon: Hand,
    key: "P",
    hint: "Drag to move, or right-drag with any tool (P)",
  },
  {
    value: "draw",
    label: "Draw",
    icon: Pencil,
    key: "D",
    hint: "Draw on the render (D)",
  },
] as const

function Tip({
  label,
  keys,
  children,
}: {
  label: string
  keys?: string
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>
        {label} {keys && <Kbd>{keys}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

function Tools({ item }: { item: Item }) {
  const { mode } = useStore()
  const usable = { rotate: canTurn(item), pan: true, draw: !item.snapshot }
  return (
    <div className="@container flex h-20 shrink-0 items-center gap-6 border-t px-4">
      <div className="flex items-center gap-1">
        <ToggleGroup
          type="single"
          spacing={1}
          aria-label="Tool"
          value={mode}
          onValueChange={(v) => v && store.setMode(v as Mode)}
        >
          {modes.map(({ value, label, icon: Icon, hint }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              disabled={!usable[value]}
              title={hint}
              className={
                value === "draw"
                  ? "data-[state=on]:bg-mark data-[state=on]:text-white"
                  : "data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              }
            >
              <Icon data-icon="inline-start" />
              <span className="sr-only @3xl:not-sr-only">{label}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Tip label="Undo mark" keys="Ctrl Z">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Undo mark"
            disabled={item.marks.length === 0}
            onClick={() => store.undo(item)}
          >
            <Undo2 />
          </Button>
        </Tip>
      </div>
      {item.count > 1 ? <Turntable item={item} /> : <div className="flex-1" />}
      <div className="flex items-center">
        <Tip label="Zoom out, or scroll">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            onClick={() => store.zoomBy(item, 0.8)}
          >
            <Minus />
          </Button>
        </Tip>
        <span className="w-11 text-center text-sm [font-stretch:88%]">
          {Math.round(item.zoom * 100)}%
        </span>
        <Tip label="Zoom in, or scroll">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            onClick={() => store.zoomBy(item, 1.25)}
          >
            <Plus />
          </Button>
        </Tip>
        <Separator
          orientation="vertical"
          className="mx-1 h-5 data-vertical:self-center"
        />
        <Tip label="Fit to window" keys="F">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Fit to window"
            onClick={() => store.fit(item)}
          >
            <Maximize />
          </Button>
        </Tip>
      </div>
    </div>
  )
}

/** Labels that sit on a picture need their own ground to stay readable. */
const onPicture =
  "rounded-md bg-background/85 px-2 py-1 text-xs text-foreground"

function ReferencePane({ item }: { item: Item }) {
  const view = store.reference(item)
  if (!view) return null
  const other =
    closestView(item.views, yawOf(item), item.pitch, !view.body) !== view
  return (
    <section
      aria-label="Reference"
      className="relative min-w-0 flex-1 overflow-hidden bg-muted"
    >
      {/* Every picture stays loaded, so the match never flickers while the camera turns. */}
      {item.views.map((v) => (
        <img
          key={v.path + v.stamp}
          src={host.picture(v)}
          alt={`${v.label} reference`}
          hidden={v !== view}
          draggable={false}
          onError={() => {
            store.broken.add(v.path)
            store.changed()
          }}
          className="absolute inset-0 size-full object-contain"
        />
      ))}
      {store.broken.has(view.path) && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm">
          Can't open {view.path.split(/[\\/]/).pop()}
        </p>
      )}
      <p className={`absolute top-3 left-3 ${onPicture}`}>
        {view.body ? "Body reference" : "Reference"}, {view.label.toLowerCase()}
      </p>
      <div className="absolute top-3 right-3 flex gap-1.5">
        {other && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => store.set(item, { preferBody: !view.body })}
          >
            Show {view.body ? "face" : "body"}
          </Button>
        )}
        <Tip label="Hide reference">
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Hide reference"
            onClick={() => store.set(item, { hideReference: true })}
          >
            <X />
          </Button>
        </Tip>
      </div>
    </section>
  )
}

function Bench({ item }: { item: Item }) {
  const { problem } = useStore()
  return (
    <>
      <div className="flex min-h-0 flex-1 gap-px bg-background">
        <section
          aria-label="Render"
          className={cn(
            "relative min-w-0 flex-1 overflow-hidden",
            item.source.project ? "bg-studio" : "bg-muted"
          )}
        >
          {item.image && <Stage item={item as Item & { image: ImageBitmap }} />}
          {item.snapshot && (
            <div className="absolute top-3 left-3 flex w-[148px] flex-col gap-2 rounded-lg bg-background p-2 text-xs">
              <SnapshotInset item={item} />
              <p className="px-0.5 text-pretty">
                The render changed. Your draft stays with this earlier view.
              </p>
              <Button
                variant="outline"
                size="xs"
                onClick={() => store.discardSnapshot(item)}
              >
                Discard view
              </Button>
            </div>
          )}
          <div className="absolute top-3 right-3 flex gap-1.5">
            {item.hideReference && item.views.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => store.set(item, { hideReference: false })}
              >
                Show reference
              </Button>
            )}
            <Tip label="Add a reference picture for this angle">
              <Button
                variant="secondary"
                size="sm"
                disabled={!item.image}
                onClick={() => store.addReference(item)}
              >
                <ImagePlus data-icon="inline-start" />
                Add reference
              </Button>
            </Tip>
          </div>
          {item.count > 1 && (
            <p
              className={`absolute bottom-3 left-3 flex gap-3 [font-stretch:88%] ${onPicture}`}
            >
              <span>Yaw {Math.round(yawOf(item) * 10) / 10}°</span>
              {item.source.project && <span>Pitch {item.pitch}°</span>}
            </p>
          )}
          {problem && (
            <p
              role="status"
              className="absolute right-3 bottom-3 flex max-w-[60%] items-start gap-2 rounded-md bg-background px-3 py-2 text-xs select-text"
            >
              <TriangleAlert className="mt-px size-3.5 shrink-0" />
              <span className="min-w-0 break-words">
                Can't update the render, trying again. {problem}
              </span>
            </p>
          )}
        </section>
        <ReferencePane item={item} />
      </div>
      <Tools item={item} />
    </>
  )
}

export function App() {
  const { items, current, closing, folder, problem } = useStore()

  useEffect(() => {
    void store.start()
    const key = (e: KeyboardEvent) => {
      const item = store.current
      if (!item || store.closing) return
      if (e.ctrlKey && e.key === "Enter") return void store.send(item)
      if ((e.target as HTMLElement).tagName === "TEXTAREA") return
      const k = e.key.toLowerCase()
      if (e.ctrlKey && k === "z") store.undo(item)
      if (e.ctrlKey || e.altKey || e.metaKey) return
      const mode = modes.find((m) => m.key.toLowerCase() === k)
      if (mode && (mode.value !== "rotate" || canTurn(item)))
        store.setMode(mode.value)
      if (k === "f") store.fit(item)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])

  const title = current
    ? `${current.source.name} - Blood Review`
    : "Blood Review"
  useEffect(() => {
    document.title = title
  }, [title])

  return (
    <TooltipProvider delayDuration={400}>
      <div className="flex h-svh">
        {current ? (
          <Tabs
            value={current.source.path}
            onValueChange={(path) => store.select(path)}
            className="min-w-0 flex-1 gap-0"
          >
            <div className="h-11 shrink-0 [scrollbar-width:none] overflow-x-auto overflow-y-hidden px-2">
              <TabsList variant="line" className="h-11! gap-2 p-0">
                {items.map((i) => (
                  <TabsTrigger
                    key={i.source.path}
                    value={i.source.path}
                    title={i.source.path}
                    className="max-w-56 px-2.5 group-data-horizontal/tabs:after:bottom-0"
                  >
                    <span className="truncate">{i.source.name}</span>
                    {isDraft(i) && <Ring className="size-3! text-mark" />}
                    {isDraft(i) && (
                      <span className="sr-only">, has unsent feedback</span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            <TabsContent
              value={current.source.path}
              tabIndex={-1}
              className="flex min-h-0 flex-col"
            >
              <Bench item={current} />
            </TabsContent>
          </Tabs>
        ) : (
          <Empty className="flex-1">
            <EmptyHeader className="max-w-lg">
              <EmptyMedia>
                <Ring className="size-10 text-mark" />
              </EmptyMedia>
              <EmptyTitle>Nothing to review yet</EmptyTitle>
              <EmptyDescription className="max-w-lg">
                {problem ??
                  "Create or edit a character with human_blood and it opens here."}
                <span className="mt-2 block text-xs wrap-anywhere select-text">
                  Watching {folder}
                </span>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        <NotePanel item={current} />
      </div>
      <AlertDialog
        open={closing}
        onOpenChange={(open) => {
          store.closing = open
          store.changed()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close without sending?</AlertDialogTitle>
            <AlertDialogDescription>
              Your unsent feedback on{" "}
              {items
                .filter(isDraft)
                .map((i) => i.source.name)
                .join(", ")}{" "}
              will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep reviewing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void host.close()}
            >
              Discard and close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Above the tools, so a message never covers them. */}
      <Toaster position="bottom-left" offset={{ bottom: 96, left: 16 }} />
    </TooltipProvider>
  )
}
