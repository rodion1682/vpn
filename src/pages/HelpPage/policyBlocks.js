import { webUrl } from '@/api/publicContent'

// Read published text into plain Vue data. Only the text and HTTP(S) links reach the page.
export function policyBlocks(source) {
  const template = document.createElement('template')
  template.innerHTML = source
  template.content
    .querySelectorAll('script,style,svg,iframe,object,template,noscript')
    .forEach(node => node.remove())
  const blocks = []
  let headingCount = 0

  function inline(node) {
    if (node.nodeType === Node.TEXT_NODE) return [{ text: node.textContent }]
    if (node.nodeName === 'BR') return [{ text: '\n' }]
    if (node.nodeName === 'A') {
      const href = webUrl(node.getAttribute('href'))
      return [{ text: node.textContent, href }]
    }
    return [...node.childNodes].flatMap(inline)
  }
  function visit(parent) {
    let line = []
    function flush() {
      if (line.some(part => part.text.trim()))
        blocks.push({ tag: 'p', parts: line })
      line = []
    }
    for (const node of parent.childNodes) {
      if (/^H[1-6]$/.test(node.nodeName)) {
        flush()
        const text = node.textContent.trim()
        if (text)
          blocks.push({ tag: 'h2', id: 'section-' + ++headingCount, text })
      } else if (['OL', 'UL'].includes(node.nodeName)) {
        flush()
        const items = [...node.children]
          .filter(child => child.nodeName === 'LI')
          .map(inline)
        if (items.length)
          blocks.push({ tag: node.nodeName.toLowerCase(), items })
      } else if (
        ['P', 'DIV', 'ARTICLE', 'SECTION', 'BLOCKQUOTE'].includes(node.nodeName)
      ) {
        flush()
        visit(node)
      } else if (node.nodeType === Node.TEXT_NODE && !source.includes('<')) {
        flush()
        for (const text of node.textContent
          .split(/\n+/)
          .map(s => s.trim())
          .filter(Boolean))
          blocks.push({ tag: 'p', parts: [{ text }] })
      } else line.push(...inline(node))
    }
    flush()
  }
  visit(template.content)
  return blocks
}
