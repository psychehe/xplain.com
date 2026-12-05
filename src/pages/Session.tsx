import { useEffect, useState } from 'react'
import { loadIndex, loadSession, timeRange, type SessionDetail } from '../lib/programme'
import { href } from '../lib/router'

export default function Session({ id }: { id: number }) {
  const [session, setSession] = useState<SessionDetail | null>(null)
  const [tz, setTz] = useState('UTC')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setSession(null)
    Promise.all([loadSession(id), loadIndex()])
      .then(([s, idx]) => {
        setSession(s)
        setTz(idx.conference.timeZone)
      })
      .catch((e: Error) => setError(e.message))
  }, [id])

  if (error) return <p className="text-sm text-red-400">{error}</p>
  if (!session) return <p className="text-sm text-neutral-400">Loading session…</p>

  return (
    <div className="space-y-4">
      <a href={href('/')} className="text-sm text-neutral-400 hover:text-neutral-200">
        ← All sessions
      </a>
      <div>
        <p className="text-xs text-neutral-400">
          {timeRange(session.start, session.end, tz)} · {session.room}
        </p>
        <h1 className="mt-1 text-xl font-semibold leading-snug">{session.name}</h1>
      </div>

      <p className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-300">
        Live support needs the room's caption feed, which is not available for this programme. Try the demo talk on the
        home page to see the live view.
      </p>

      <ol className="space-y-3">
        {session.papers.map((p, i) => (
          <li key={p.id} className="rounded-xl border border-neutral-800 p-3">
            <p className="text-xs text-neutral-500">Talk {i + 1}</p>
            <p className="mt-0.5 font-medium leading-snug">{p.title}</p>
            <p className="mt-1 text-xs text-neutral-400">
              {p.authors
                .slice(0, 4)
                .map((a) => a.name)
                .join(', ')}
              {p.authors.length > 4 && ` +${p.authors.length - 4}`}
            </p>
            {p.abstract && (
              <details className="mt-2 text-sm text-neutral-300">
                <summary className="cursor-pointer text-neutral-400">Abstract</summary>
                <p className="mt-2 leading-relaxed">{p.abstract}</p>
              </details>
            )}
            <div className="mt-2 flex gap-4 text-sm">
              {p.doi && (
                <a href={p.doi} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                  Paper (ACM DL)
                </a>
              )}
              {p.video && (
                <a href={p.video} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                  Presentation video
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
