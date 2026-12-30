/*! Adapted from pingdotgg/t3code at 3a0f27b: TimelineOverlays.tsx, ComposerAttachmentStrip.tsx and formatAttachmentSize. MIT, Copyright (c) 2026 T3 Tools Inc. See LICENSE. */
import { useState } from "react"
import { FileIcon, PaperclipIcon, XIcon } from "lucide-react"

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

function Remove({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      aria-label={`Remove ${name}`}
      className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
      onClick={onClick}
      title="Remove"
      type="button"
    >
      <XIcon className="size-3" />
    </button>
  )
}

/** A square for a picture, or a wide tile with the name and size for anything else. */
export function AttachmentTile({
  name,
  size,
  url,
  onRemove,
}: {
  name: string
  size: number
  url: string | null
  onRemove: () => void
}) {
  // Windows calls some files pictures that the page cannot show, such as HEIC.
  const [failed, setFailed] = useState(false)
  return (
    <li
      className={`relative h-16 overflow-hidden rounded-lg border border-line bg-panel ${url && !failed ? "w-16" : "w-40"}`}
      title={name}
    >
      {url && !failed ? (
        <img
          alt={name}
          className="size-full object-cover"
          draggable={false}
          onError={() => setFailed(true)}
          src={url}
        />
      ) : (
        <div className="flex h-full items-center gap-2 pr-7 pl-2.5">
          <FileIcon aria-hidden className="size-4 shrink-0 text-muted" />
          <span className="min-w-0 text-xs leading-snug">
            <span className="block truncate">{name}</span>
            <span className="block text-muted tabular-nums">
              {formatSize(size)}
            </span>
          </span>
        </div>
      )}
      <Remove name={name} onClick={onRemove} />
    </li>
  )
}
