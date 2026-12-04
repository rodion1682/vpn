import { webUrl } from '@/services/publicContent'

const ignoredElements = 'script,style,svg,iframe,object,template,noscript'
const containers = new Set(['P', 'DIV', 'ARTICLE', 'SECTION', 'BLOCKQUOTE'])

function inlineParts(node) {
  if (node.nodeType === Node.TEXT_NODE) return [{ text: node.textContent }]
  if (node.nodeName === 'BR') return [{ text: '\n' }]
  if (node.nodeName === 'A') {
    return [{ text: node.textContent, href: webUrl(node.getAttribute('href')) }]
  }
  return Array.from(node.childNodes).flatMap(inlineParts)
}

function plainParagraphs(text) {
  return text
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => ({ tag: 'p', parts: [{ text: line }] }))
}

function listItems(list) {
  return Array.from(list.children)
    .filter(child => child.nodeName === 'LI')
    .map(inlineParts)
}

function htmlBlocks(root) {
  const blocks = []
  let headingCount = 0

  function appendChildren(parent) {
    let paragraph = []

    function endParagraph() {
      if (paragraph.some(part => part.text.trim())) {
        blocks.push({ tag: 'p', parts: paragraph })
      }
      paragraph = []
    }

    for (const node of parent.childNodes) {
      const tag = node.nodeName
      if (/^H[1-6]$/.test(tag)) {
        endParagraph()
        const text = node.textContent.trim()
        if (text)
          blocks.push({ tag: 'h2', id: 'section-' + ++headingCount, text })
      } else if (tag === 'OL' || tag === 'UL') {
        endParagraph()
        const items = listItems(node)
        if (items.length) blocks.push({ tag: tag.toLowerCase(), items })
      } else if (containers.has(tag)) {
        endParagraph()
        appendChildren(node)
      } else {
        paragraph.push(...inlineParts(node))
      }
    }
    endParagraph()
  }

  appendChildren(root)
  return blocks
}

export function policyBlocks(source) {
  const template = document.createElement('template')
  template.innerHTML = source

  const content = template.content
  if (!source.includes('<')) return plainParagraphs(content.textContent)

  content.querySelectorAll(ignoredElements).forEach(node => node.remove())
  return htmlBlocks(content)
}
