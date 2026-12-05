import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { GLOSS_LANGUAGES, labelOf } from '../lib/options'
import type { Profile } from '../lib/profile'
import {
  areaLine,
  familiarVariant,
  formatClock,
  rankQuestions,
  suppressionReason,
  type Segment,
  type Signals,
  type Talk,
  type Term,
  type TranscriptLine,
} from '../lib/talk'

// ---------- term highlighting ----------

export type Matcher = { re: RegExp | null; map: Map<string, string> }

export function useTermMatcher(terms: Term[]): Matcher {
  return useMemo(() => {
    const map = new Map<string, string>()
    terms.forEach((t) => t.variants.forEach((v) => map.set(v.toLowerCase(), t.id)))
    const keys = [...map.keys()]
      .sort((a, b) => b.length - a.length)
      .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    return { re: keys.length ? new RegExp(`\\b(${keys.join('|')})\\b`, 'gi') : null, map }
  }, [terms])
}

export type HighlightProps = {
  matcher: Matcher
  forYou: Set<string>
  active: string | null
  onTerm: (id: string) => void
}

/** Renders text with every term in the term bank as a button; terms pushed to the attendee are in accent colour. */
function Highlighted({ text, matcher, forYou, active, onTerm }: HighlightProps & { text: string }) {
  if (!matcher.re) return <>{text}</>
  const parts: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(matcher.re)) {
    const id = matcher.map.get(m[0].toLowerCase())
    if (!id || m.index === undefined) continue
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(
      <button
        key={m.index}
        type="button"
        onClick={() => onTerm(id)}
        className={[
          'rounded font-semibold underline decoration-dotted underline-offset-4',
          forYou.has(id) ? 'text-accent' : 'text-neutral-100',
          active === id ? 'bg-accent/25 px-0.5' : '',
        ].join(' ')}
      >
        {m[0]}
      </button>,
    )
    last = m.index + m[0].length
  }
  parts.push(text.slice(last))
  return <>{parts}</>
}

// ---------- talk structure ----------

/** Where the talk is: the current part by name, and a thin bar with one segment per part. */
export function PartBar({ segments, t }: { segments: Segment[]; t: number }) {
  const index = segments.findIndex((s) => t >= s.startMs && t < s.endMs)
  const ended = index === -1 && segments.length > 0 && t >= segments[segments.length - 1].endMs
  const current = index >= 0 ? segments[index] : null
  return (
    <div className="flex items-center gap-3 px-1">
      <p className="shrink-0 text-xs text-neutral-300">
        {ended ? (
          'Talk ended'
        ) : current ? (
          <>
            <span className="font-medium text-neutral-50">{current.label}</span>
            <span className="text-neutral-400">
              {' '}
              · part {index + 1} of {segments.length}
            </span>
          </>
        ) : (
          'Not started'
        )}
      </p>
      <ol aria-label="Talk parts" className="flex min-w-0 flex-1 gap-1">
        {segments.map((s) => {
          const span = s.endMs - s.startMs
          const fill = Math.min(1, Math.max(0, (t - s.startMs) / span))
          return (
            <li key={s.id} style={{ flex: `${span} 1 0%` }} className="h-1 overflow-hidden rounded-full bg-neutral-700" title={s.label}>
              <span className="sr-only">
                {s.label}: {fill >= 1 ? 'finished' : fill > 0 ? 'in progress' : 'not started'}
              </span>
              <div className="h-full bg-accent" style={{ width: `${fill * 100}%` }} />
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ---------- transcript ----------

export function TranscriptPane({ lines, note, highlight }: { lines: TranscriptLine[]; note: string; highlight: HighlightProps }) {
  const box = useRef<HTMLDivElement>(null)
  const [follow, setFollow] = useState(true)

  useEffect(() => {
    if (follow && box.current) box.current.scrollTop = box.current.scrollHeight
  }, [lines.length, follow])

  const onScroll = () => {
    const el = box.current
    if (el) setFollow(el.scrollHeight - el.scrollTop - el.clientHeight < 40)
  }

  return (
    <section aria-label="Live transcript" className="relative h-full">
      <div ref={box} onScroll={onScroll} className="h-full overflow-y-auto px-2 py-1 text-[17px] leading-relaxed">
        {lines.length === 0 && <p className="text-sm text-neutral-400">{note}</p>}
        {lines.map((l, i) => (
          <span key={l.startMs} className={i === lines.length - 1 ? 'text-neutral-50' : 'text-neutral-400'}>
            <Highlighted text={l.text} {...highlight} />{' '}
          </span>
        ))}
      </div>
      {!follow && (
        <button
          type="button"
          onClick={() => setFollow(true)}
          className="absolute bottom-2 right-2 min-h-9 rounded-full bg-neutral-700 px-3 text-xs text-neutral-50 shadow"
        >
          Back to now ↓
        </button>
      )}
    </section>
  )
}

// ---------- explanation card ----------

type CardProps = {
  term: Term | null
  profile: Profile | null
  held: boolean
  emptyText: string
  related: Term[]
  onKnew: () => void
  onKeep: () => void
  onResume: () => void
  onOpen: (id: string) => void
}

/** Renders text in which **marked words** are highlighted, so the key words can be read at a glance. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-accent">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  )
}

export const plain = (text: string) => text.replace(/\*\*/g, '')

const CARD_LABELS: Record<string, [string, string]> = { zh: ['本演讲中', '本研究中'] }

/**
 * A short definition and what the term does in this talk; for attendees who reported using the
 * method, only how this study applied it. Shown in the gloss language when the demo has it.
 */
export function TermCard({ term, profile, held, emptyText, related, onKnew, onKeep, onResume, onOpen }: CardProps) {
  if (!term) {
    return <div className="flex h-full items-center justify-center p-4 text-center text-sm text-neutral-400">{emptyText}</div>
  }
  const lang = profile?.glossLang ?? null
  const detail = familiarVariant(term, profile)
  const definition = (lang && term.gloss[lang]) || term.definition
  const more = (lang && term.moreGloss?.[lang]) || term.more
  const detailText = detail && ((lang && detail.gloss?.[lang]) || detail.text)
  const [talkLabel, studyLabel] = (lang && CARD_LABELS[lang]) || ['In this talk', 'In this study']
  return (
    <article className="flex h-full flex-col">
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-2 pt-3">
        <h2 aria-live="polite" className="font-serif text-[22px] leading-tight text-neutral-50">
          {term.term}
        </h2>
        {lang && !term.gloss[lang] && (
          <p className="text-xs text-neutral-400">No {labelOf(GLOSS_LANGUAGES, lang)} gloss in this demo.</p>
        )}
        {detailText ? (
          <div className="rounded-xl bg-neutral-800 px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">{studyLabel}</p>
            <p className="text-base leading-snug text-neutral-100">
              <Rich text={detailText} />
            </p>
          </div>
        ) : (
          <>
            <p className="text-base leading-snug text-neutral-100">
              <Rich text={definition} />
            </p>
            <div className="rounded-xl bg-neutral-800 px-3 py-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">{talkLabel}</p>
              <p className="text-base leading-snug text-neutral-100">
                <Rich text={more} />
              </p>
            </div>
          </>
        )}
        {related.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-1">
            <span className="text-xs text-neutral-400">Related:</span>
            {related.map((r) => (
              <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="min-h-9 rounded-full bg-neutral-800 px-3 text-sm text-accent">
                {r.term}
              </button>
            ))}
          </div>
        )}
        <p className="px-1 text-xs text-neutral-400">Source: {detail ? detail.source : term.source}</p>
      </div>
      <div className="flex items-center gap-2 px-3 pb-3 pt-1">
        {held ? (
          <button type="button" onClick={onResume} className="min-h-11 flex-1 rounded-xl bg-neutral-800 text-sm text-neutral-50">
            Done · resume
          </button>
        ) : (
          <button type="button" onClick={onKnew} className="min-h-11 flex-1 rounded-xl bg-neutral-800 text-sm text-neutral-200">
            I knew this
          </button>
        )}
        <button
          type="button"
          onClick={onKeep}
          disabled={held}
          className="min-h-11 flex-1 rounded-xl bg-accent-strong/25 text-sm font-medium text-neutral-50 disabled:opacity-40"
        >
          {held ? "Kept open" : "Keep open"}
        </button>
      </div>
    </article>
  )
}

// ---------- what was just said (segment summary) ----------

const segmentBullets = (segment: Segment, lang: string | null) => (lang && segment.bulletsGloss?.[lang]) || segment.bullets
const segmentLabel = (segment: Segment, lang: string | null) => (lang && segment.labelGloss?.[lang]) || segment.label

export function SummaryBody({ segment, profile }: { segment: Segment; profile: Profile | null }) {
  const forYou = areaLine(segment.forYou, profile)
  return (
    <div className="space-y-2 text-base leading-snug">
      <p className="text-xs text-neutral-400">
        Said from {formatClock(segment.startMs)} to {formatClock(segment.endMs)}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-neutral-100">
        {segmentBullets(segment, profile?.glossLang ?? null).map((b) => (
          <li key={b}>
            <Rich text={b} />
          </li>
        ))}
      </ul>
      {forYou.personal && (
        <div className="rounded-xl bg-tailored/10 px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-wide text-tailored">Link to {forYou.domain}</p>
          <p className="text-[15px] leading-snug text-neutral-100">{forYou.text}</p>
        </div>
      )}
    </div>
  )
}

/** One segment while the talk runs ("Just said"). */
export function JustSaid({ segments, current, profile }: { segments: Segment[]; current: Segment | null; profile: Profile | null }) {
  const lang = profile?.glossLang ?? null
  return (
    <div className="h-full overflow-y-auto px-4 pb-2 pt-3">
      {segments.length ? (
        <>
          {segments.map((segment) => (
            <div key={segment.id} className="mb-3">
              <h2 className="mb-1 font-serif text-lg text-neutral-50">Just said · {segmentLabel(segment, lang)}</h2>
              <SummaryBody segment={segment} profile={profile} />
            </div>
          ))}
          {current && current.id !== segments[0].id && (
            <p className="text-xs text-neutral-400">Now: {current.label}. Its summary appears when it ends.</p>
          )}
        </>
      ) : (
        <p className="pt-4 text-center text-sm text-neutral-400">
          The summary of “{current?.label ?? 'this part'}” appears when that part of the talk ends. Summaries cover only what
          has been said.
        </p>
      )}
    </div>
  )
}

/**
 * After the talk: the main takeaway and every segment, with key words highlighted. A segment is marked
 * when the attendee opened its summary or one of its terms during the talk (a record, not a measure).
 */
export function Recap({ talk, profile, signals }: { talk: Talk; profile: Profile | null; signals: Signals }) {
  const lang = profile?.glossLang ?? null
  const [copied, setCopied] = useState(false)
  const takeaway = talk.takeaway && ((lang && talk.takeaway.gloss?.[lang]) || talk.takeaway.text)
  const checked = (s: Segment) =>
    signals.justSaid.includes(s.id) ||
    talk.occurrences.some((o) => o.atMs >= s.startMs && o.atMs < s.endMs && signals.opened.includes(o.termId))
  const zh = lang === 'zh'

  const copy = async () => {
    const lines = [
      talk.title,
      `${talk.authors} · ${talk.venue} · doi:${talk.doi}`,
      '',
      ...(takeaway ? [plain(takeaway), ''] : []),
      ...talk.segments.flatMap((s) => [segmentLabel(s, lang), ...segmentBullets(s, lang).map((b) => `- ${plain(b)}`), '']),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n').trim())
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="h-full space-y-3 overflow-y-auto px-4 pb-3 pt-3">
      {takeaway && (
        <div className="rounded-xl bg-neutral-800 px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">{zh ? '核心结论' : 'Takeaway'}</p>
          <p className="text-base leading-snug text-neutral-100">
            <Rich text={takeaway} />
          </p>
        </div>
      )}
      {talk.segments.map((s) => (
        <div key={s.id}>
          <h2 className="mb-1 flex items-baseline gap-2 font-serif text-lg text-neutral-50">
            {segmentLabel(s, lang)}
            {checked(s) && <span className="font-sans text-xs text-neutral-400">{zh ? '演讲中查看过' : 'Checked during talk'}</span>}
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-base leading-snug text-neutral-100">
            {segmentBullets(s, lang).map((b) => (
              <li key={b}>
                <Rich text={b} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <button type="button" onClick={copy} className="min-h-11 w-full rounded-xl bg-accent-strong/25 text-sm font-medium text-neutral-50">
        {copied ? (zh ? '已复制' : 'Copied') : zh ? '复制摘要' : 'Copy summary'}
      </button>
    </div>
  )
}

// ---------- related questions (after the talk, before Q&A) ----------

export function Questions({ talk, profile, signals }: { talk: Talk; profile: Profile | null; signals: Signals }) {
  const ranked = useMemo(() => rankQuestions(talk, profile, signals), [talk, profile, signals])
  const [all, setAll] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const list = all ? ranked : ranked.slice(0, 3)

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(id)
    } catch {
      setCopied(null)
    }
  }

  return (
    <div className="h-full space-y-2 overflow-y-auto px-4 pb-2 pt-3">
      <h2 className="font-serif text-lg text-neutral-50">Related questions for Q&amp;A</h2>
      <p className="text-xs text-neutral-400">Starting points to edit in your own words. The talk may already have answered some.</p>
      {list.map(({ question, why }) => {
        const draft = drafts[question.id]
        const text = draft ?? plain(question.text)
        return (
          <div key={question.id} className="space-y-1 rounded-xl bg-neutral-800 p-2">
            {editing === question.id ? (
              <>
                <label className="sr-only" htmlFor={`q-${question.id}`}>
                  Edit question
                </label>
                <textarea
                  id={`q-${question.id}`}
                  value={text}
                  autoFocus
                  onChange={(e) => setDrafts({ ...drafts, [question.id]: e.target.value })}
                  rows={3}
                  className="w-full resize-none rounded-lg bg-neutral-900 p-2 text-base leading-snug text-neutral-100"
                />
              </>
            ) : (
              <p className="px-1 text-base leading-snug text-neutral-100">
                {draft === undefined ? <Rich text={question.text} /> : draft}
              </p>
            )}
            <div className="flex items-center justify-between gap-2">
              <p className="px-1 text-xs text-neutral-400">{why.length ? `Because ${why.join('; ')}.` : 'From this talk.'}</p>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(editing === question.id ? null : question.id)}
                  className="min-h-9 rounded-lg bg-neutral-700 px-3 text-xs"
                >
                  {editing === question.id ? 'Done' : 'Edit'}
                </button>
                <button type="button" onClick={() => copy(question.id, text)} className="min-h-9 rounded-lg bg-neutral-700 px-3 text-xs">
                  {copied === question.id ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        )
      })}
      {!all && ranked.length > 3 && (
        <button type="button" onClick={() => setAll(true)} className="min-h-10 w-full rounded-xl bg-neutral-800 text-sm">
          Show all {ranked.length} questions
        </button>
      )}
      <p className="text-[11px] text-neutral-400">{talk.questionsNote}</p>
    </div>
  )
}

// ---------- sheets ----------

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  // Runs once on open: the replay re-renders the parent every 200 ms, which must not move focus.
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-30 flex items-end bg-black/60" onClick={onClose}>
      <div
        className="mx-auto max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-neutral-900 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="min-h-10 rounded-full px-3 text-sm text-neutral-300">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Every term in this talk's bank, including those not pushed as cards, so filtering can be undone. */
export function AllTerms({ talk, profile, t, onOpen }: { talk: Talk; profile: Profile | null; t: number; onOpen: (id: string) => void }) {
  const spoken = new Map(talk.occurrences.map((o) => [o.termId, o.atMs]))
  const terms = [...talk.terms].sort((a, b) => (spoken.get(a.id) ?? 0) - (spoken.get(b.id) ?? 0))
  return (
    <ul className="space-y-1.5">
      {terms.map((x) => {
        const at = spoken.get(x.id) ?? 0
        const reason = suppressionReason(x, profile)
        return (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => onOpen(x.id)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl bg-neutral-800 px-3 py-2 text-left"
            >
              <span>
                <span className={['font-medium', reason ? 'text-neutral-200' : 'text-accent'].join(' ')}>{x.term}</span>
                {reason && <span className="block text-xs text-neutral-400">Not pushed: {reason.toLowerCase()}</span>}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-neutral-400">{at <= t ? formatClock(at) : 'later'}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
