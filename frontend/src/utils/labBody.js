import { sanitizeRichHTML } from './sanitizeRichHTML'

// Task text written by admins: rich HTML, or short Markdown (## heading, - list,
// `code`, ``` blocks, **bold**). Tokens such as [[mulai-mesin]] become widgets.
export const LAB_TOKENS = ['mulai-mesin', 'buka-terminal', 'buka-firefox', 'ikon-terminal', 'ikon-cmd', 'desktop']

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const inline = value => escape(value)
	.replace(/`([^`]+)`/g, '<code>$1</code>')
	.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

function markdown(text) {
	const out = []
	const lines = text.replace(/\r/g, '').split('\n')
	let paragraph = [], list = [], code = null
	const flush = () => {
		if (paragraph.length) out.push('<p>' + paragraph.map(inline).join(' ') + '</p>')
		if (list.length) out.push('<ul>' + list.map(item => '<li>' + inline(item) + '</li>').join('') + '</ul>')
		paragraph = []; list = []
	}
	for (const line of lines) {
		if (code) {
			if (line.trim().startsWith('```')) { out.push('<pre><code>' + escape(code.join('\n')) + '</code></pre>'); code = null }
			else code.push(line)
			continue
		}
		if (line.trim().startsWith('```')) { flush(); code = []; continue }
		const heading = line.match(/^#{1,4}\s+(.*)$/)
		if (heading) { flush(); out.push('<h3>' + inline(heading[1]) + '</h3>'); continue }
		const item = line.match(/^\s*[-*]\s+(.*)$/)
		if (item) { if (paragraph.length) flush(); list.push(item[1]); continue }
		if (!line.trim()) { flush(); continue }
		if (list.length) flush()
		paragraph.push(line.trim())
	}
	if (code) out.push('<pre><code>' + escape(code.join('\n')) + '</code></pre>')
	flush()
	return out.join('')
}

// → [{ html }, { token }] in reading order.
export function labBodySegments(body) {
	const source = String(body || '')
	const parts = source.split(/\[\[([a-z-]+)\]\]/)
	const segments = []
	parts.forEach((part, index) => {
		if (index % 2) {
			if (LAB_TOKENS.includes(part)) segments.push({ token: part })
			return
		}
		if (!part.trim()) return
		const html = /^\s*</.test(part) ? sanitizeRichHTML(part) : markdown(part)
		if (html) segments.push({ html })
	})
	return segments
}
