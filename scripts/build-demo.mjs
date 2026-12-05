// Builds public/demo/<id>.json for the replay demo.
// Inputs (demo-src/<id>/):
//   deck_text.json  slide text and speaker notes extracted from the authors' deck;
//                   each note starts with "READ ALOUD | m:ss–m:ss" (slide timing).
//   content.json    hand-written talk metadata, segments with summaries, and the term bank.
// The transcript is the "READ ALOUD" text split into sentences, with times spread over each
// slide's interval in proportion to sentence length. A recorded caption file (WebVTT) should
// replace it when available.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const id = process.argv[2] ?? 'cui2026'
const srcDir = path.join(here, '../demo-src', id)
const deck = JSON.parse(fs.readFileSync(path.join(srcDir, 'deck_text.json'), 'utf8'))
const content = JSON.parse(fs.readFileSync(path.join(srcDir, 'content.json'), 'utf8'))

const toMs = (mmss) => {
  const [m, s] = mmss.split(':').map(Number)
  return (m * 60 + s) * 1000
}

const slides = []
const transcript = []

for (const d of deck) {
  const head = d.notes[0] ?? ''
  const m = head.match(/READ ALOUD\s*\|\s*(\d+:\d{2})\s*[–-]\s*(\d+:\d{2})\s*(.*)$/)
  if (!m) throw new Error(`Slide ${d.slide}: no "READ ALOUD | m:ss–m:ss" header`)
  const startMs = toMs(m[1])
  const endMs = toMs(m[2])

  // Spoken text: rest of the header paragraph plus following paragraphs, up to any backup section.
  const paras = [m[3], ...d.notes.slice(1)]
  const stop = paras.findIndex((p) => /Q&A BACKUP|DO NOT READ/i.test(p))
  const spoken = (stop >= 0 ? paras.slice(0, stop).concat(paras[stop].split(/Q&A BACKUP/i)[0]) : paras)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  const sentences = spoken.split(/(?<=[.?!])\s+(?=[A-Z“"])/).filter(Boolean)
  const total = sentences.reduce((n, s) => n + s.length, 0)
  let t = startMs
  for (const s of sentences) {
    const dur = Math.round(((endMs - startMs) * s.length) / total)
    transcript.push({ startMs: t, endMs: t + dur, text: s, slide: d.slide })
    t += dur
  }

  const meta = content.slides.find((s) => s.n === d.slide) ?? { title: '', subtitle: '' }
  const skip = new Set([meta.title.toLowerCase(), meta.subtitle.toLowerCase()])
  const isRef = (line) => /\b(19|20)\d{2}\b/.test(line) && /(;|et al|&)/.test(line)
  const body = d.text
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && !/^\d+$/.test(line) && !skip.has(line.toLowerCase()) && !isRef(line))
  const refs = d.text.filter(isRef)
  slides.push({ n: d.slide, title: meta.title, subtitle: meta.subtitle, body, refs, startMs, endMs })
}

// First spoken occurrence of each term; each term is explained once per talk.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const occurrences = []
for (const term of content.terms) {
  let best = null
  for (const v of term.variants) {
    const re = new RegExp(`\\b${escape(v)}\\b`, 'i')
    for (const line of transcript) {
      const hit = line.text.match(re)
      if (!hit) continue
      const at = line.startMs + Math.round(((line.endMs - line.startMs) * hit.index) / line.text.length)
      if (!best || at < best.atMs) best = { termId: term.id, atMs: at }
      break
    }
  }
  if (!best) console.warn(`Term not spoken in transcript: ${term.term}`)
  else occurrences.push(best)
}
occurrences.sort((a, b) => a.atMs - b.atMs)

const segments = content.segments.map((s) => ({
  ...s,
  startMs: slides.find((x) => x.n === s.fromSlide).startMs,
  endMs: slides.find((x) => x.n === s.toSlide).endMs,
}))

// The app shows no slides, so "talk slide 2" in a source becomes the time that slide was spoken.
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
const slideAt = (n) => clock(slides.find((x) => x.n === Number(n)).startMs)
const toClock = (source) =>
  source.replace(/\b([Tt])alk slides? (\d+)(?:–(\d+))?/g, (_, T, a, b) =>
    b ? `${T}alk, ${slideAt(a)}–${clock(slides.find((x) => x.n === Number(b)).endMs)}` : `${T}alk, ${slideAt(a)}`,
  )
const terms = content.terms.map((t) => ({
  ...t,
  source: toClock(t.source),
  ...(t.familiar ? { familiar: { ...t.familiar, source: toClock(t.familiar.source) } } : {}),
}))

const out = {
  ...content,
  ...(content.takeaway ? { takeaway: { ...content.takeaway, source: toClock(content.takeaway.source) } } : {}),
  terms,
  durationMs: slides.at(-1).endMs,
  slides,
  segments,
  transcript,
  occurrences,
}
const outDir = path.join(here, '../public/demo')
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, `${id}.json`), JSON.stringify(out))
console.log(
  `${id}: ${slides.length} slides, ${transcript.length} transcript lines, ${occurrences.length}/${content.terms.length} terms spoken, ${(out.durationMs / 1000).toFixed(0)} s`,
)
