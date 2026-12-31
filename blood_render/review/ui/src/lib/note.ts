/** A file that goes with the note. `url` shows a picture. */
export type Attachment = {
  id: string
  name: string
  file: File
  url: string | null
}

/** Marks where a file sits in a draft. These characters are private use, so nobody types them. */
export const token = (id: string) => `\uE000${id}\uE001`
const tokens = /\uE000([^\uE001]*)\uE001/

/** Splits a draft into its words and the ids of the files placed among them. */
export function parts(note: string): ({ text: string } | { id: string })[] {
  return note
    .split(tokens)
    .map((part, n) => (n % 2 ? { id: part } : { text: part }))
    .filter((part) => "id" in part || part.text !== "")
}
export const words = (note: string) =>
  note
    .split(tokens)
    .filter((_, n) => n % 2 === 0)
    .join("")
    .trim()

/** The note as the agent reads it: a placed file is its saved name in square brackets. */
export const written = (note: string, names: Map<string, string>) =>
  parts(note)
    .map((p) =>
      "id" in p ? (names.has(p.id) ? `[${names.get(p.id)}]` : "") : p.text
    )
    .join("")
    .trim()

/** A sent note, split where it names one of its own files. */
export function readBack<F extends { name: string }>(
  note: string,
  files: F[]
): (string | F)[] {
  let found: (string | F)[] = [note]
  for (const file of files)
    found = found.flatMap((part) =>
      typeof part !== "string"
        ? [part]
        : part
            .split(`[${file.name}]`)
            .flatMap((text, n) => (n ? [file, text] : [text]))
    )
  return found.filter((part) => part !== "")
}
