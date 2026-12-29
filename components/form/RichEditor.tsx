'use client'

import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { Field } from './Field'
import s from './editor.module.css'

type Props = { name: string; label: string; defaultHtml: string; hint?: string; error?: string; minHeight?: number; onDirty?: () => void }

/** 굵게, 작은 제목, 인용, 목록, 링크만 쓰는 본문 칸. 값은 숨은 칸에 HTML로 담긴다. */
export function RichEditor({ name, label, defaultHtml, hint, error, minHeight, onDirty }: Props) {
  const id = useId()
  const [html, setHtml] = useState(defaultHtml)
  const [linking, setLinking] = useState<string | null>(null)

  const attributes: Record<string, string> = {
    class: 'prose', role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': `${id}l`, 'data-name': name,
    ...(hint || error ? { 'aria-describedby': [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(' ') } : {}),
    ...(error ? { 'aria-invalid': 'true' } : {}),
  }
  const editor = useEditor({
    extensions: [StarterKit.configure({
      heading: { levels: [2] }, code: false, codeBlock: false, strike: false, italic: false, underline: false, horizontalRule: false,
      link: { openOnClick: false },
    })],
    content: defaultHtml,
    immediatelyRender: false,
    editorProps: { attributes },
    onUpdate: ({ editor: e }) => { setHtml(e.isEmpty ? '' : e.getHTML()); onDirty?.() },
  })
  // 오류가 생기거나 사라질 때 읽어 주는 이름을 맞춘다
  useEffect(() => { editor?.setOptions({ editorProps: { attributes } }) }, [editor, error]) // eslint-disable-line react-hooks/exhaustive-deps

  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: !!e?.isActive('bold'), heading: !!e?.isActive('heading'), quote: !!e?.isActive('blockquote'), list: !!e?.isActive('bulletList'), link: !!e?.isActive('link'),
    }),
  })

  function applyLink() {
    const url = (linking ?? '').trim()
    if (!editor) return
    const href = !url ? '' : /^(https?:|mailto:|tel:|\/)/i.test(url) ? url : `https://${url}`
    const chain = editor.chain().focus().extendMarkRange('link')
    if (!href) chain.unsetLink().run()
    else if (editor.state.selection.empty && !on?.link) chain.insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href } }] }).run()
    else chain.setLink({ href }).run()
    setLinking(null)
  }
  const linkKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); applyLink() }
    if (e.key === 'Escape') { e.preventDefault(); setLinking(null); editor?.commands.focus() }
  }

  return (
    <div className="field">
      <span className="label" id={`${id}l`} onClick={() => editor?.commands.focus()}>{label}</span>
      {hint && <p className="hint" id={`${id}h`}>{hint}</p>}
      <input type="hidden" name={name} value={html} />
      <div className={s.box}>
        <div className={s.tools} role="group" aria-label={`${label} 서식`}>
          <button type="button" aria-pressed={!!on?.bold} onClick={() => editor?.chain().focus().toggleBold().run()}>굵게</button>
          <button type="button" aria-pressed={!!on?.heading} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>작은 제목</button>
          <button type="button" aria-pressed={!!on?.quote} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>인용</button>
          <button type="button" aria-pressed={!!on?.list} onClick={() => editor?.chain().focus().toggleBulletList().run()}>목록</button>
          <button type="button" aria-pressed={!!on?.link} aria-expanded={linking !== null} onClick={() => setLinking(linking === null ? String(editor?.getAttributes('link').href ?? '') : null)}>링크</button>
        </div>
        {linking !== null && (
          <div className={s.link}>
            <Field label="링크 주소" name="" value={linking} autoFocus inputMode="url" onChange={(e) => setLinking(e.target.value)} onKeyDown={linkKey} />
            <button type="button" className="btn sm" onClick={applyLink}>적용</button>
            {on?.link && <button type="button" className="btn line sm" onClick={() => { editor?.chain().focus().extendMarkRange('link').unsetLink().run(); setLinking(null) }}>링크 빼기</button>}
          </div>
        )}
        <div className={s.area} style={minHeight ? { minHeight } : undefined} onClick={(e) => { if (e.target === e.currentTarget) editor?.commands.focus('end') }}>
          <EditorContent editor={editor} />
        </div>
      </div>
      {error && <p className="err" id={`${id}e`}>{error}</p>}
    </div>
  )
}
