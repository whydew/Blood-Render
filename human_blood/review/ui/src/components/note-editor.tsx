import { useEffect } from "react"
import { Document } from "@tiptap/extension-document"
import { HardBreak } from "@tiptap/extension-hard-break"
import { Paragraph } from "@tiptap/extension-paragraph"
import { Text } from "@tiptap/extension-text"
import { Placeholder, UndoRedo } from "@tiptap/extensions"
import {
  EditorContent,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  type Editor,
  type JSONContent,
  type NodeViewProps,
} from "@tiptap/react"

import { parts, token, type Attachment } from "@/lib/note"
import { store, type Item } from "@/lib/store"
import { FileChip } from "@/t3code/attachments"
import { splitTransferredFiles } from "@/t3code/workspaceFileDrop"

function PlacedFile({ node, selected }: NodeViewProps) {
  return (
    <NodeViewWrapper
      as="span"
      className={`inline-flex max-w-full items-baseline rounded-sm ${selected ? "bg-accent-surface" : ""}`}
    >
      <FileChip name={node.attrs.name} picture={node.attrs.picture} />
    </NodeViewWrapper>
  )
}

/** One file in the text. It moves, copies and deletes like a single letter. */
const Placed = Node.create({
  name: "file",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes: () => ({
    id: { default: "" },
    name: { default: "" },
    picture: { default: false },
  }),
  parseHTML: () => [
    {
      tag: "span[data-file]",
      getAttrs: (el) => ({
        id: el.dataset.file,
        name: el.dataset.name,
        picture: el.dataset.picture === "true",
      }),
    },
  ],
  renderHTML: ({ node }) => [
    "span",
    {
      "data-file": node.attrs.id,
      "data-name": node.attrs.name,
      "data-picture": `${node.attrs.picture}`,
    },
  ],
  renderText: ({ node }) => `[${node.attrs.name}]`,
  addNodeView: () => ReactNodeViewRenderer(PlacedFile, { as: "span" }),
})

const chip = (f: Attachment): JSONContent => ({
  type: "file",
  attrs: { id: f.id, name: f.name, picture: f.url !== null },
})

function toDoc(item: Item): JSONContent {
  const line = (text: string): JSONContent => ({
    type: "paragraph",
    content: parts(text).flatMap((p) => {
      if ("text" in p) return [{ type: "text", text: p.text }]
      const file = item.files.find((f) => f.id === p.id)
      return file ? [chip(file)] : []
    }),
  })
  return { type: "doc", content: item.note.split("\n").map(line) }
}
const toNote = (editor: Editor) =>
  editor.getText({
    blockSeparator: "\n",
    textSerializers: { file: ({ node }) => token(node.attrs.id) },
  })

/** Puts files where the caret is, with a space on each side unless there is one already. */
function place(editor: Editor, files: Attachment[]) {
  const { $to } = editor.state.selection
  const { parent, parentOffset: at } = $to
  const beside = (from: number, to: number) =>
    parent.textBetween(from, to, undefined, "x")
  const content: JSONContent[] = files.flatMap((f) => [
    chip(f),
    { type: "text", text: " " },
  ])
  if (at > 0 && /\S/.test(beside(at - 1, at)))
    content.unshift({ type: "text", text: " " })
  // Typing goes on after the space that was already there.
  const spaced = at < parent.content.size && /\s/.test(beside(at, at + 1))
  if (spaced) content.pop()
  const chain = editor.chain().insertContentAt($to.pos, content)
  if (spaced)
    chain.command(({ tr, commands }) =>
      commands.setTextSelection(tr.selection.to + 1)
    )
  chain.focus().run()
}

/** The words of a note, with its files placed among them. */
export function NoteEditor({ item }: { item: Item }) {
  const editor = useEditor({
    extensions: [
      Document,
      Paragraph,
      Text,
      HardBreak,
      UndoRedo,
      Placed,
      Placeholder.configure({ placeholder: "What should change?" }),
    ],
    content: toDoc(item),
    onUpdate: ({ editor }) => store.write(item, toNote(editor)),
    editorProps: {
      attributes: {
        id: "note",
        role: "textbox",
        "aria-label": "Note",
        "aria-multiline": "true",
        class:
          "max-h-64 min-h-24 overflow-y-auto px-3 py-2.5 leading-normal wrap-anywhere outline-none select-text",
      },
      handleKeyDown: (_, e) => {
        if (e.key !== "Enter" || !e.ctrlKey) return false
        void store.send(item)
        return true
      },
      handlePaste: (_, e) => {
        // Copied cells and web text bring a picture of themselves along. Keep those as text.
        const data = e.clipboardData
        if (!data || data.types.includes("text/plain")) return false
        const { files } = splitTransferredFiles(data)
        if (files.length) store.attach(item, files)
        return files.length > 0
      },
      // The panel around this takes dropped files.
      handleDrop: (_, e) => !!e.dataTransfer?.types.includes("Files"),
    },
  })

  useEffect(() => {
    store.place = (files) => place(editor, files)
    return () => {
      store.place = null
    }
  }, [editor])

  // Sending clears the note and removing a file takes its chip away. Neither is a step to undo.
  useEffect(() => {
    if (editor.isEditable !== !!item.image)
      editor.setEditable(!!item.image, false)
    const { tr, doc } = editor.state
    doc.descendants((node, at) => {
      if (
        node.type.name === "file" &&
        !item.files.some((f) => f.id === node.attrs.id)
      ) {
        const end = at + node.nodeSize
        const spaced = doc.resolve(end).nodeAfter?.text?.startsWith(" ")
        tr.delete(tr.mapping.map(at), tr.mapping.map(spaced ? end + 1 : end))
      }
    })
    if (tr.docChanged)
      // Not an edit either: the store already has the note without them.
      editor.view.dispatch(
        tr.setMeta("addToHistory", false).setMeta("preventUpdate", true)
      )
    if (toNote(editor) !== item.note)
      editor
        .chain()
        .setMeta("addToHistory", false)
        .setContent(toDoc(item), { emitUpdate: false })
        .run()
  })

  return <EditorContent editor={editor} />
}
