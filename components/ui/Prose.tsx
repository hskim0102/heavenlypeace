/** 저장할 때 서버가 정제한 HTML만 받는다. */
export function Prose({ html, id }: { html: string; id?: string }) {
  return <div id={id} className="prose" dangerouslySetInnerHTML={{ __html: html }} />
}
