import { Slider as SliderPrimitive } from "radix-ui"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { canTurn, store, type Item } from "@/lib/store"
import { cn } from "cn"

const sides = [
  ["Front", 0],
  ["Right", 90],
  ["Back", 180],
  ["Left", 270],
  ["Front", 360],
] as const
const ticks = Array.from({ length: 25 }, (_, i) => i * 15)
const at = (yaw: number) => ({ left: `${(yaw / 360) * 100}%` })

/** A full turn laid flat. Drag it, pick a side, or jump to an angle that has a reference picture. */
export function Turntable({ item }: { item: Item }) {
  const free = canTurn(item)
  const go = (yaw: number, pitch = 0) =>
    store.turn(item, (yaw * item.count) / 360, pitch)
  const settle = () => {
    store.turning = false
    store.changed()
  }
  const pictures = item.hideReference
    ? []
    : item.views.filter(
        (v, n) =>
          item.views.findIndex(
            (o) => o.yaw === v.yaw && o.pitch === v.pitch
          ) === n
      )

  return (
    <div
      className={cn(
        "relative h-14 min-w-0 flex-1 transition-opacity",
        !free && "opacity-45"
      )}
    >
      <SliderPrimitive.Root
        className="absolute inset-x-0 top-3 flex h-6 cursor-ew-resize touch-none items-center data-disabled:cursor-default"
        min={0}
        max={item.count}
        step={1}
        value={[item.wantedFrame]}
        disabled={!free}
        onPointerDown={() => (store.turning = free)}
        onValueChange={([frame]) => store.turn(item, frame)}
        onValueCommit={settle}
        onLostPointerCapture={settle}
      >
        <SliderPrimitive.Track className="relative h-full grow">
          {ticks.map((t) => (
            <span
              key={t}
              style={at(t)}
              className={cn(
                "absolute bottom-0 w-px -translate-x-1/2 bg-foreground/35",
                t % 90 === 0
                  ? "h-3.5 bg-foreground/70"
                  : t % 45 === 0
                    ? "h-2.5"
                    : "h-1.5"
              )}
            />
          ))}
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label="Turn"
          aria-valuetext={`${Math.round((item.wantedFrame * 360) / item.count)} degrees`}
          className="block h-6 w-1 rounded-full bg-foreground outline-none after:absolute after:-inset-x-2 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/60"
        />
      </SliderPrimitive.Root>
      {pictures.map((v) => (
        <Tooltip key={v.path}>
          <TooltipTrigger asChild>
            <button
              disabled={!free}
              aria-label={`Turn to the ${v.label} reference`}
              style={at(((v.yaw % 360) + 360) % 360)}
              onClick={() => go(v.yaw, v.pitch)}
              className="absolute top-0 grid h-3 w-4 -translate-x-1/2 place-items-center rounded-sm outline-none before:h-2 before:w-1.5 before:rounded-[1px] before:border before:border-foreground/80 before:bg-foreground/25 hover:before:bg-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </TooltipTrigger>
          <TooltipContent>{v.label} reference</TooltipContent>
        </Tooltip>
      ))}
      {sides.map(([label, yaw]) => (
        <button
          key={yaw}
          disabled={!free}
          style={at(yaw)}
          onClick={() => go(yaw)}
          className="absolute bottom-0 -translate-x-1/2 rounded-sm px-1 text-xs text-muted-foreground [font-stretch:88%] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {label}
        </button>
      ))}
    </div>
  )
}
