import { useEffect, useMemo, useState } from 'react'
import { dayKey, dayLabel, loadIndex, timeRange, type ProgrammeIndex } from '../lib/programme'
import { href } from '../lib/router'

export default function Home({ hasProfile }: { hasProfile: boolean }) {
  const [index, setIndex] = useState<ProgrammeIndex | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [day, setDay] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    loadIndex().then(setIndex).catch((e: Error) => setError(e.message))
  }, [])

  const tz = index?.conference.timeZone ?? 'UTC'

  const days = useMemo(() => {
    if (!index) return []
    const seen = new Map<string, number>()
    index.sessions.forEach((s) => {
      const k = dayKey(s.start, tz)
      if (!seen.has(k)) seen.set(k, s.start)
    })
    return [...seen.entries()].map(([key, ms]) => ({ key, label: dayLabel(ms, tz) }))
  }, [index, tz])

  const activeDay = day ?? days[0]?.key ?? null
  const q = query.trim().toLowerCase()

  const sessions = useMemo(() => {
    if (!index) return []
    return index.sessions.filter((s) => {
      if (q) return s.name.toLowerCase().includes(q) || s.talks.some((t) => t.toLowerCase().includes(q))
      return dayKey(s.start, tz) === activeDay
    })
  }, [index, q, activeDay, tz])

  return (
    <div className="space-y-5">
      {!hasProfile && (
        <a href={href('setup')} className="block rounded-2xl border border-accent/50 bg-accent/10 p-4">
          <p className="font-medium">Set up in about 30 seconds</p>
          <p className="mt-1 text-sm text-neutral-300">
            Tell the app your areas and methods. It explains terms that may be new to you, and for methods you use it
            shows how the study applied them.
          </p>
        </a>
      )}

      <a href={href('live/cui2026')} className="block rounded-2xl border border-neutral-700 bg-neutral-900 p-4 hover:border-accent">
        <p className="text-xs font-medium uppercase tracking-wide text-accent">Demo talk · replay</p>
        <p className="mt-1 font-medium">XPLAIN: A Proactive Scaffold Across Speech Processing Stages</p>
        <p className="mt-1 text-sm text-neutral-400">
          CUI 2026 talk (10 min), replayed from its timed transcript. Switch between demo profiles to compare explanations.
        </p>
      </a>

      <section aria-labelledby="programme-heading" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h1 id="programme-heading" className="text-lg font-semibold">
            Paper sessions
          </h1>
          {index && <span className="text-xs text-neutral-500">CHI {index.conference.year} programme</span>}
        </div>

        <label className="block">
          <span className="sr-only">Search sessions and talks</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sessions and talk titles"
            className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-base placeholder:text-neutral-500"
          />
        </label>

        {!q && days.length > 0 && (
          <div role="tablist" aria-label="Conference day" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {days.map((d) => (
              <button
                key={d.key}
                role="tab"
                aria-selected={d.key === activeDay}
                onClick={() => setDay(d.key)}
                className={[
                  'min-h-10 shrink-0 rounded-full border px-3 text-sm',
                  d.key === activeDay ? 'border-accent bg-accent/15' : 'border-neutral-700 text-neutral-300',
                ].join(' ')}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}
        {!index && !error && <p className="text-sm text-neutral-400">Loading programme…</p>}

        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id}>
              <a href={href(`s/${s.id}`)} className="block rounded-xl border border-neutral-800 p-3 hover:border-neutral-600">
                <div className="flex justify-between gap-3 text-xs text-neutral-400">
                  <span>
                    {q && `${dayLabel(s.start, tz)} · `}
                    {timeRange(s.start, s.end, tz)}
                  </span>
                  <span className="truncate">{s.room}</span>
                </div>
                <p className="mt-1 font-medium leading-snug">{s.name}</p>
                <p className="mt-1 text-xs text-neutral-500">{s.talks.length} talks</p>
              </a>
            </li>
          ))}
        </ul>
        {index && sessions.length === 0 && <p className="text-sm text-neutral-400">No sessions match.</p>}
      </section>
    </div>
  )
}
