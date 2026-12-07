import mammoth from 'mammoth'
import JSZip from 'jszip'
import { extractText, getDocumentProxy } from 'unpdf'

export async function extractFromFile(name, buf) {
  const n = name.toLowerCase()
  if (n.endsWith('.pdf')) {
    const pdf = await getDocumentProxy(new Uint8Array(buf))
    const { text } = await extractText(pdf, { mergePages: false })
    return text.map((t, i) => '\n[[Page ' + (i + 1) + ']]\n' + t).join('')
  }
  if (n.endsWith('.docx')) {
    return (await mammoth.extractRawText({ buffer: buf })).value
  }
  if (n.endsWith('.pptx')) {
    const zip = await JSZip.loadAsync(buf)
    const files = Object.keys(zip.files)
      .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]))
    let t = ''
    for (let i = 0; i < files.length; i++) {
      const xml = await zip.files[files[i]].async('string')
      const parts = [...xml.matchAll(/<a:t[^>]*>([^<]*)<\/a:t>/g)].map((x) =>
        x[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      )
      t += '\n[[Slide ' + (i + 1) + ']]\n' + parts.join(' ')
    }
    return t
  }
  if (n.endsWith('.txt') || n.endsWith('.md')) return buf.toString('utf8')
  throw new Error('Use a PDF, Word (.docx), PowerPoint (.pptx) or text file.')
}
