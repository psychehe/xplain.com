// Demo talk data (built by scripts/build-demo.mjs) and the rules that decide which
// explanation cards an attendee sees and when (design v2, §7 and §8).
import type { Profile, Proactivity } from './profile'
import { DOMAINS, QUICK_CHECK, labelOf } from './options'

export type Slide = {
  n: number
  title: string
  subtitle: string
  body: string[]
  refs: string[]
  startMs: number
  endMs: number
}

export type TranscriptLine = { startMs: number; endMs: number; text: string; slide: number }

export type Term = {
  id: string
  term: string
  variants: string[]
  tags: string[]
  definition: string
  gloss: Record<string, string>
  source: string
  area: Record<string, string>
  more: string
  /** false: background term, never pushed as a card; it stays tappable and is linked from `related`. */
  push?: boolean
  related?: string[]
  /** Study details shown instead of the definition to attendees who report using one of these methods. */
  familiar?: { methods: string[]; text: string; source: string; gloss?: Record<string, string> }
  /** "In this talk" in the gloss language. Text marked **like this** is highlighted. */
  moreGloss?: Record<string, string>
}

export type Segment = {
  id: string
  label: string
  startMs: number
  endMs: number
  bullets: string[]
  forYou: Record<string, string>
  labelGloss?: Record<string, string>
  bulletsGloss?: Record<string, string[]>
}

export type Question = { id: string; text: string; segment: string; terms: string[]; tags: string[] }

export type Talk = {
  id: string
  title: string
  subtitle: string
  authors: string
  venue: string
  doi: string
  transcriptNote: string
  questionsNote: string
  durationMs: number
  slides: Slide[]
  segments: Segment[]
  transcript: TranscriptLine[]
  terms: Term[]
  questions: Question[]
  occurrences: { termId: string; atMs: number }[]
  /** The talk's main point (slide 13); text marked **like this** is highlighted. */
  takeaway?: { text: string; gloss?: Record<string, string>; source: string }
}

export async function loadTalk(id: string): Promise<Talk> {
  const res = await fetch(`${import.meta.env.BASE_URL}demo/${encodeURIComponent(id)}.json`)
  if (!res.ok) throw new Error(`Demo talk "${id}" not found`)
  return (await res.json()) as Talk
}

/** Minimum time a card stays before the next one may replace it (ParseJargon used 7 s). */
export const MIN_DISPLAY_MS = 7_000
/** Cards that would be delayed longer than this go straight to the list. */
const MAX_DELAY_MS = 15_000

const GAP_MS: Record<Proactivity, number | null> = { high: 15_000, medium: 30_000, low: null }

/**
 * Why a term is not pushed as a card, or null if it is. Such terms stay highlighted, tappable,
 * and listed under "All terms": the profile lowers their priority and does not hide them.
 */
export function suppressionReason(term: Term, p: Profile | null): string | null {
  if (term.push === false) return 'Background term, linked from a related card'
  if (!p) return null
  if (p.moreTerms.includes(term.id)) return null
  if (p.knewTerms.includes(term.id)) return 'You marked this as known'
  if (familiarVariant(term, p)) return null
  const known = new Set([...p.domains, ...p.methods])
  const shared = term.tags.find((t) => known.has(t))
  if (shared) return 'In your area or methods'
  const quick = QUICK_CHECK.find((q) => q.term.toLowerCase() === term.term.toLowerCase())
  if (quick && p.quickCheckKnown.includes(quick.term)) return 'You know this term (quick check)'
  return null
}

/** The study-detail version of a card, chosen only from what the attendee reported in Setup (Q2 methods or Q4 quick check). */
export function familiarVariant(term: Term, p: Profile | null) {
  if (!term.familiar || !p) return null
  const quick = QUICK_CHECK.find((q) => q.term.toLowerCase() === term.term.toLowerCase())
  if (quick && p.quickCheckKnown.includes(quick.term)) return term.familiar
  return p.methods.some((m) => term.familiar!.methods.includes(m)) ? term.familiar : null
}

export type ScheduledCard = { termId: string; spokenAt: number; shownAt: number | null }

/**
 * Decides, for the whole talk, when each spoken term gets a card. Deterministic, so seeking
 * in the replay gives the same result. `shownAt === null` means the term goes only to the list.
 */
export function scheduleCards(talk: Talk, p: Profile | null): ScheduledCard[] {
  const gap = GAP_MS[p?.proactivity ?? 'medium']
  const out: ScheduledCard[] = []
  let lastShown = -Infinity
  for (const o of talk.occurrences) {
    const term = talk.terms.find((t) => t.id === o.termId)
    if (!term || suppressionReason(term, p)) continue
    if (gap === null || p?.supports.cards === false) {
      out.push({ termId: o.termId, spokenAt: o.atMs, shownAt: null })
      continue
    }
    const earliest = Math.max(o.atMs, lastShown + Math.max(gap, MIN_DISPLAY_MS))
    if (earliest - o.atMs > MAX_DELAY_MS) {
      out.push({ termId: o.termId, spokenAt: o.atMs, shownAt: null })
    } else {
      out.push({ termId: o.termId, spokenAt: o.atMs, shownAt: earliest })
      lastShown = earliest
    }
  }
  return out
}

/**
 * The line that links a term or summary to the attendee's area. Fallback order: the first chosen
 * domain with written content, then the general line. `domain` is null when the general line was used.
 */
export function areaLine(lines: Record<string, string>, p: Profile | null) {
  const key = p?.domains.find((d) => lines[d])
  return key
    ? { text: lines[key], personal: true, domain: labelOf(DOMAINS, key) }
    : { text: lines.default, personal: false, domain: null }
}

export type Signals = { opened: string[]; justSaid: string[] }

/**
 * Ranks the related questions shown after the talk, before Q&A, by terms the attendee opened or kept,
 * parts they asked to recap, and their profile. These are interaction records, not evidence of difficulty.
 * A background match adds at most 1.5 points, so adding more manual tags cannot multiply that boost.
 */
export function rankQuestions(talk: Talk, p: Profile | null, s: Signals) {
  const known = new Set([...(p?.domains ?? []), ...(p?.methods ?? [])])
  return talk.questions
    .map((q, order) => {
      const why: string[] = []
      let score = 0
      const opened = q.terms.filter((t) => s.opened.includes(t))
      const termName = (id: string) => talk.terms.find((x) => x.id === id)?.term ?? id
      if (opened.length) {
        score += 2 * opened.length
        why.push(`you opened or kept “${opened.map(termName).join('”, “')}”`)
      }
      if (s.justSaid.includes(q.segment)) {
        score += 2
        why.push(`you asked to recap “${talk.segments.find((x) => x.id === q.segment)?.label}”`)
      }
      if (q.tags.some((t) => known.has(t))) score += 1.5
      return { question: q, score, why, order }
    })
    .sort((a, b) => b.score - a.score || a.order - b.order)
}

export function formatClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
