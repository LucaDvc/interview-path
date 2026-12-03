import { marked } from 'marked'

marked.setOptions({ gfm: true })

export function renderMarkdown(source: string): string {
  const html = marked.parse(source, { async: false })
  return html.replace(/<a href="(https?:)/g, '<a target="_blank" rel="noopener noreferrer" href="$1')
}
