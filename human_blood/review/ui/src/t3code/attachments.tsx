/*! Adapted from pingdotgg/t3code at 3a0f27b: TimelineOverlays.tsx, ComposerAttachmentStrip.tsx, ContextChip.tsx, composerInlineChip.ts and formatAttachmentSize. MIT, Copyright (c) 2026 T3 Tools Inc. See LICENSE. */
import { FileIcon, ImageIcon, PaperclipIcon, XIcon } from "lucide-react"

import type { Attachment } from "@/lib/note"

export function FileDropOverlay() {
  return (
    <div className="pointer-events-none absolute inset-2 z-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent/60 bg-panel/80">
      <div
        className="flex items-center gap-2 rounded-full border border-accent/25 bg-app/95 px-4 py-2.5 text-sm font-medium shadow-lg"
        role="status"
      >
        <PaperclipIcon aria-hidden className="size-4 text-accent" />
        Drop files to attach
      </div>
    </div>
  )
}

function formatSize(bytes: number) {
  if (bytes === 0) return "0 bytes"
  const kilobytes = Math.max(1, Math.ceil(bytes / 1024))
  // Pick the unit after rounding, so 1023.5 KB reads "1.0 MB", not "1024 KB".
  return kilobytes < 1024
    ? `${kilobytes} KB`
    : `${(kilobytes / 1024).toFixed(1)} MB`
}

/** Shortens the middle, so the start and the file type both stay readable. */
function middleTruncate(name: string, max = 28) {
  const characters = Array.from(name)
  if (characters.length <= max) return name
  const end = 11
  return `${characters.slice(0, max - 1 - end).join("")}…${characters.slice(-end).join("")}`
}

/** A file where it was placed in the text: an icon and its name, in the text's own color. */
export function FileChip({
  name,
  picture,
}: {
  name: string
  picture: boolean
}) {
  const Icon = picture ? ImageIcon : FileIcon
  return (
    <span
      className="inline-flex max-w-full items-center gap-[0.25em] leading-[normal] font-semibold"
      title={name}
    >
      <Icon aria-hidden className="size-[1em] shrink-0 self-center" />
      <span className="min-w-0 self-baseline overflow-x-clip text-ellipsis whitespace-nowrap">
        {middleTruncate(name)}
      </span>
    </span>
  )
}

/** Pictures as thumbnails, then one quiet line for each other file. */
export function AttachmentStrip({
  files,
  onRemove,
  onUnreadable,
}: {
  files: Attachment[]
  onRemove: (file: Attachment) => void
  /** Windows calls some files pictures that the page cannot show, such as HEIC. */
  onUnreadable: (file: Attachment) => void
}) {
  if (!files.length) return null
  return (
    <ul
      aria-label="Attached files"
      className="flex max-h-40 flex-wrap gap-x-2 gap-y-1.5 overflow-y-auto px-3 pt-3"
    >
      {files.map(
        (f) =>
          f.url && (
            <li
              className="group/file relative size-14 overflow-hidden rounded-lg bg-video"
              key={f.id}
              title={f.name}
            >
              <img
                alt={f.name}
                className="size-full object-cover"
                draggable={false}
                onError={() => onUnreadable(f)}
                src={f.url}
              />
              <span className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-white/15 ring-inset" />
              <button
                aria-label={`Remove ${f.name}`}
                className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-black/65 text-white opacity-0 ring-1 ring-white/20 transition-opacity group-hover/file:opacity-100 hover:bg-black/85 focus-visible:opacity-100"
                onClick={() => onRemove(f)}
                title="Remove"
                type="button"
              >
                <XIcon className="size-3" />
              </button>
            </li>
          )
      )}
      {files.map(
        (f) =>
          !f.url && (
            <li
              className="flex h-6 w-full min-w-0 items-center gap-2 text-[13px]"
              key={f.id}
              title={f.name}
            >
              <FileIcon aria-hidden className="size-4 shrink-0 text-muted" />
              <span className="min-w-0 truncate">{f.name}</span>
              <span className="ml-auto shrink-0 text-xs text-muted tabular-nums">
                {formatSize(f.file.size)}
              </span>
              <button
                aria-label={`Remove ${f.name}`}
                className="-mr-1 icon-btn size-6! text-muted hover:text-text"
                onClick={() => onRemove(f)}
                title="Remove"
                type="button"
              >
                <XIcon className="size-3.5" />
              </button>
            </li>
          )
      )}
    </ul>
  )
}
