import { useEffect, useRef, useState } from 'react'

type PreviewState = 'loading' | 'ready' | 'error'

// Only reviewed, static archive files from this repository are previewed.
// Shadow DOM preserves the document's own stylesheet without iframe policies.
const allowedTags = new Set('main nav a header div h1 p article img strong small details summary svg rect text circle h2 ol li em table thead tr th tbody td figure figcaption path hr pre code h3 g br ul section desc title time blockquote span footer'.split(' '))
const urlAttributes = new Set(['href', 'src', 'xlink:href'])
function safeUrl(value: string, image: boolean) {
  if (image && /^data:image\/(?:png|jpeg|webp|gif|svg\+xml);base64,/i.test(value)) return true
  try {
    const url = new URL(value, window.location.origin)
    return image ? url.origin === window.location.origin && /^https?:$/.test(url.protocol)
      : ['https:', 'http:', 'mailto:'].includes(url.protocol)
  } catch { return false }
}

export default function ArchivePreview({ href, title }: { href: string; title: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<PreviewState>('loading')

  useEffect(() => {
    const controller = new AbortController()
    const element = host.current
    if (!element) return
    const root = element.shadowRoot ?? element.attachShadow({ mode: 'open' })
    root.replaceChildren()
    setState('loading')
    async function load() {
      try {
        if (!/^\/ressourcen\/[a-z0-9-]+\.html$/.test(href)) throw new Error('Invalid archive path')
        const response = await fetch(href, { signal: controller.signal, credentials: 'same-origin' })
        if (!response.ok) throw new Error('Archive unavailable')
        const parsed = new DOMParser().parseFromString(await response.text(), 'text/html')
        const main = parsed.body.querySelector(':scope > main')
        const stylesheet = parsed.head.querySelector('style')?.textContent
        if (!main || !stylesheet || parsed.querySelector('script, iframe, object, embed, form, base') ||
            /@import|url\s*\(|expression\s*\(/i.test(stylesheet)) throw new Error('Invalid archive document')
        for (const node of main.querySelectorAll('*')) {
          if (!allowedTags.has(node.localName)) { node.remove(); continue }
          for (const attr of Array.from(node.attributes)) {
            const name = attr.name.toLowerCase()
            if (name.startsWith('on') || ['srcset', 'ping', 'srcdoc', 'autofocus', 'formaction'].includes(name) ||
                (name === 'style' && /url\s*\(|expression\s*\(|@import/i.test(attr.value)) ||
                (urlAttributes.has(name) && !safeUrl(attr.value, node.localName === 'img'))) {
              node.removeAttribute(attr.name)
            }
          }
          if (node.localName === 'a') node.setAttribute('rel', 'noopener noreferrer')
        }
        if (controller.signal.aborted) return
        const style = document.createElement('style')
        style.textContent = ':host{display:block;color-scheme:light;background:#fff;color:#20242a;font:16px/1.65 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-align:left} ' + stylesheet
          + ' main{min-width:0;overflow-wrap:anywhere} table{display:block;max-width:100%;overflow-x:auto} img,svg{max-width:100%;height:auto} '
        main.setAttribute('role', 'presentation')
        root.replaceChildren(style, document.importNode(main, true))
        setState('ready')
      } catch {
        if (!controller.signal.aborted) setState('error')
      }
    }
    void load()
    return () => { controller.abort(); root.replaceChildren() }
  }, [href])

  return (
    <div className="archive-preview">
      {state === 'loading' && <p role="status">Gesprächsvorschau wird geladen …</p>}
      {state === 'error' && <p role="status">Die Vorschau konnte nicht geladen werden. <a href={href}>Vollständiges HTML öffnen</a>.</p>}
      <div ref={host} className="archive-preview__document" hidden={state !== 'ready'} tabIndex={state === 'ready' ? 0 : -1} role="region" aria-label={title} />
      {state === 'ready' && <p className="archive-preview__hint"><a href={href}>Gespräch ohne Vorschau-Rahmen öffnen</a></p>}
      <noscript><p>Die Vorschau benötigt JavaScript. <a href={href}>Vollständiges HTML öffnen</a>.</p></noscript>
    </div>
  )
}
