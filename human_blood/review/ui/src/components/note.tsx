import { Send } from "lucide-react"

import { Ring } from "@/components/ring"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  priorities,
  store,
  useStore,
  type Item,
  type Priority,
} from "@/lib/store"

/** The whole panel is the note. What goes with it, and how urgent it is, sit at the bottom. */
export function NotePanel({ item }: { item: Item | null }) {
  const { linked, sending } = useStore()
  const marks = (item?.snapshot ?? item)?.marks.length ?? 0
  return (
    <aside className="flex w-64 shrink-0 flex-col border-l bg-card lg:w-80">
      <Label
        htmlFor="note"
        className="px-5 pt-5 text-lg leading-tight font-semibold"
      >
        What should change?
      </Label>
      <Textarea
        id="note"
        value={item?.note ?? ""}
        disabled={!item?.image}
        placeholder="Write a note, draw on the render, or both."
        onChange={(e) => item && store.write(item, e.target.value)}
        className="field-sizing-fixed min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent px-5 py-3 text-[0.9375rem] leading-relaxed select-text focus-visible:ring-0 disabled:bg-transparent md:text-[0.9375rem] dark:bg-transparent dark:disabled:bg-transparent"
      />
      <div className="flex flex-col gap-4 border-t p-5">
        {item && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Ring
              className={marks ? "size-4 text-mark" : "size-4 opacity-50"}
            />
            Sends {item.snapshot ? "the earlier view" : "this view"}, with{" "}
            {marks || "no"} {marks === 1 ? "mark" : "marks"}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Label id="priority">Priority</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            aria-labelledby="priority"
            className="w-full"
            disabled={!item}
            value={item?.priority ?? "Normal"}
            onValueChange={(v) =>
              item && v && store.set(item, { priority: v as Priority })
            }
          >
            {priorities.map((p) => (
              <ToggleGroupItem
                key={p}
                value={p}
                className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {p}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <Button
          size="lg"
          className="h-10 w-full"
          disabled={!item || !store.canSend(item)}
          onClick={() => item && store.send(item)}
        >
          {sending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <Send data-icon="inline-start" />
          )}
          {linked ? "Send to agent" : "Save to inbox"}
          <Kbd className="ml-1 bg-primary-foreground/15 text-primary-foreground">
            Ctrl Enter
          </Kbd>
        </Button>
        {!linked && (
          <p className="text-xs text-pretty text-muted-foreground">
            No T3 thread is linked, so notes are saved to the inbox folder.
          </p>
        )}
      </div>
    </aside>
  )
}
