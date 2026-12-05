import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AllTerms, JustSaid, PartBar, Questions, Recap, Sheet, TermCard, TranscriptPane, useTermMatcher } from '../components/LivePanes'
import { PERSONAS } from '../lib/personas'
import type { Profile } from '../lib/profile'
import { href } from '../lib/router'
import { formatClock, loadTalk, scheduleCards, type Signals, type Talk } from '../lib/talk'

type Props = { talkId: string; profile: Profile | null; onSaveProfile: (p: Profile) => void }
type View = 'explain' | 'said' | 'questions'

/** Replays the demo talk at real time (or faster) from a single clock. */
function useReplay(durationMs: number) {
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const base = useRef({ ms: 0, at: 0 })
  const tRef = useRef(0)
  tRef.current = t

  useEffect(() => {
    if (!playing) return
    base.current = { ms: tRef.current, at: performance.now() }
    const id = window.setInterval(() => {
      const next = base.current.ms + (performance.now() - base.current.at) * speed
      if (next >= durationMs) {
        setT(durationMs)
        setPlaying(false)
      } else setT(next)
    }, 200)
    return () => window.clearInterval(id)
  }, [playing, speed, durationMs])

  const seek = useCallback((ms: number) => {
    setT(ms)
    base.current = { ms, at: performance.now() }
  }, [])

  return { t, playing, setPlaying, speed, setSpeed, seek }
}

const EMPTY_SIGNALS: Signals = { opened: [], justSaid: [] }
const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id])

export default function Live({ talkId, profile, onSaveProfile }: Props) {
  const [talk, setTalk] = useState<Talk | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [source, setSource] = useState<string>(profile ? 'me' : PERSONAS[0].id)
  const [local, setLocal] = useState<Profile | null>(null)
  const [captionFirst, setCaptionFirst] = useState(profile?.captionFirst === true)
  const [view, setView] = useState<View>('explain')
  // A card the attendee is reading (tapped or expanded). Automatic cards wait until it is released.
  const [hold, setHold] = useState<{ termId: string; at: number } | null>(null)
  const [signals, setSignals] = useState<Signals>(EMPTY_SIGNALS)
  // After "I knew this", older cards are not shown again; the panel waits for the next one.
  const [dismissedAt, setDismissedAt] = useState(-1)
  const [allTerms, setAllTerms] = useState(false)
  const [settings, setSettings] = useState(false)
  const [questionsSeen, setQuestionsSeen] = useState(false)
  const switchedAtEnd = useRef(false)
  const holdRef = useRef(false)

  useEffect(() => {
    loadTalk(talkId).then(setTalk).catch((e: Error) => setError(e.message))
  }, [talkId])

  // The profile in use: the attendee's own, or a demo persona. Switching starts a fresh session.
  useEffect(() => {
    setLocal(source === 'me' ? profile : (PERSONAS.find((p) => p.id === source)?.profile ?? null))
  }, [source, profile])

  const clock = useReplay(talk?.durationMs ?? 0)
  const { t } = clock
  const matcher = useTermMatcher(talk?.terms ?? [])
  const schedule = useMemo(() => (talk ? scheduleCards(talk, local) : []), [talk, local])
  const forYou = useMemo(() => new Set(schedule.map((s) => s.termId)), [schedule])
  const atEnd = talk !== null && t >= talk.durationMs

  // Related questions are offered once the talk ends, before Q&A. If the attendee is reading a card,
  // the view stays put and the Questions tab is marked instead.
  useEffect(() => {
    if (atEnd && !switchedAtEnd.current) {
      switchedAtEnd.current = true
      if (!holdRef.current) {
        setView('questions')
        setQuestionsSeen(true)
      }
    }
    if (!atEnd) {
      switchedAtEnd.current = false
      setQuestionsSeen(false)
      setView((v) => (v === 'questions' ? 'explain' : v))
    }
  }, [atEnd])

  if (error) return <p className="p-4 text-sm text-red-400">{error}</p>
  if (!talk) return <p className="p-4 text-sm text-neutral-400">Loading talk…</p>

  const updateLocal = (next: Profile) => {
    setLocal(next)
    if (source === 'me') onSaveProfile(next)
  }

  const shown = schedule.filter((s) => s.shownAt !== null && s.shownAt <= t)
  const latest = shown[shown.length - 1] ?? null
  const auto = latest && (latest.shownAt ?? 0) > dismissedAt ? latest : null
  const holdValid = hold && hold.at <= t ? hold : null
  holdRef.current = holdValid !== null
  const card = talk.terms.find((x) => x.id === (holdValid?.termId ?? auto?.termId)) ?? null
  const waiting = holdValid ? shown.filter((s) => (s.shownAt ?? 0) > holdValid.at && s.termId !== holdValid.termId).length : 0

  const lines = talk.transcript.filter((l) => l.startMs <= t)
  const currentSegment = talk.segments.find((s) => t >= s.startMs && t < s.endMs) ?? null
  const lastDone = [...talk.segments].reverse().find((s) => t >= s.endMs) ?? null

  const openTerm = (id: string) => {
    setHold({ termId: id, at: t })
    setSignals((s) => ({ ...s, opened: add(s.opened, id) }))
    setView('explain')
  }
  const knew = () => {
    if (card && local) {
      updateLocal({ ...local, knewTerms: add(local.knewTerms, card.id), moreTerms: local.moreTerms.filter((x) => x !== card.id) })
    }
    setHold(null)
    setDismissedAt(t)
  }
  // Keeps an automatic card on screen; recorded like opening it, with no claim about understanding.
  const keep = () => {
    if (!card) return
    setSignals((s) => ({ ...s, opened: add(s.opened, card.id) }))
    setHold({ termId: card.id, at: t })
  }
  const showSaid = () => {
    setView('said')
    if (lastDone) setSignals((s) => ({ ...s, justSaid: add(s.justSaid, lastDone.id) }))
  }

  const highlight = { matcher, forYou, active: view === 'explain' ? (card?.id ?? null) : null, onTerm: openTerm }

  // Two regions (design v3): transcript 45% and explanations 55%; the caption-first preset gives the transcript 65%.
  const flex = captionFirst ? { transcript: 65, panel: 35 } : { transcript: 45, panel: 55 }

  const emptyText =
    local?.proactivity === 'low'
      ? 'You chose low proactivity: explanations appear only when you tap a bold term.'
      : t === 0
        ? 'Press play. An explanation appears when a term that may be new to you is spoken. Tap any bold term at any time.'
        : 'No new term for you right now. Tap any bold term, or open All terms.'

  const tabs: { id: View; label: string; full: string; dot?: boolean; onClick: () => void }[] = [
    {
      id: 'explain',
      label: waiting ? `Explain · ${waiting}` : 'Explain',
      full: waiting ? `Explain, ${waiting} new terms waiting` : 'Explain terms',
      onClick: () => setView('explain'),
    },
  ]
  if (local?.supports.summaries !== false) {
    tabs.push({ id: 'said', label: atEnd ? 'Recap' : 'Just said', full: atEnd ? 'Recap of the talk' : 'What was just said?', onClick: showSaid })
  }
  // Shown only after the talk: questions are not offered while the speaker is talking.
  if (atEnd) {
    tabs.push({
      id: 'questions',
      label: 'Questions',
      full: 'Related questions for Q&A',
      dot: !questionsSeen,
      onClick: () => {
        setView('questions')
        setQuestionsSeen(true)
      },
    })
  }
  const persona = PERSONAS.find((p) => p.id === source)

  return (
    <div className="mx-auto flex h-dvh max-w-xl flex-col bg-neutral-950">
      <header className="space-y-1 px-3 pb-1 pt-2">
        <div className="flex items-center gap-2">
          <a href={href('/')} className="min-h-9 px-1 text-lg leading-9 text-neutral-400" aria-label="Back to sessions">
            ←
          </a>
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-neutral-100">{talk.title}</p>
          <button
            type="button"
            onClick={() => setSettings(true)}
            className="flex min-h-9 max-w-[45%] items-center gap-1.5 rounded-full bg-neutral-800 px-3 text-xs text-neutral-100"
            aria-label={`Viewing as ${persona?.label ?? 'my profile'}. Change demo settings`}
          >
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-tailored" />
            <span className="truncate">{persona?.short ?? 'My profile'}</span>
            <span aria-hidden="true" className="text-neutral-400">▾</span>
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              if (atEnd) {
                clock.seek(0)
                clock.setPlaying(true)
              } else clock.setPlaying(!clock.playing)
            }}
            className="min-h-9 min-w-9 rounded-full bg-accent-strong font-semibold text-neutral-950"
            aria-label={clock.playing ? 'Pause replay' : 'Play replay'}
          >
            {clock.playing ? '❚❚' : '▶'}
          </button>
          <span className="tabular-nums text-neutral-400">
            {formatClock(t)}/{formatClock(talk.durationMs)}
          </span>
          <input
            type="range"
            min={0}
            max={talk.durationMs}
            step={1000}
            value={t}
            onChange={(e) => {
              clock.seek(Number(e.target.value))
              setDismissedAt(-1)
            }}
            aria-label="Position in talk"
            className="min-w-0 flex-1 accent-indigo-400"
          />
          {clock.speed !== 1 && <span className="tabular-nums text-neutral-400">{clock.speed}×</span>}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col gap-2 px-2 pb-2">
        <PartBar segments={talk.segments} t={t} />

        <div className="min-h-0" style={{ flex: `${flex.transcript} 1 0%` }}>
          <TranscriptPane lines={lines} note={talk.transcriptNote} highlight={highlight} />
        </div>

        <section aria-label="Explanations" className="flex min-h-0 flex-col rounded-2xl bg-neutral-900" style={{ flex: `${flex.panel} 1 0%` }}>
          <div className="flex items-center gap-1 px-2 pt-2">
            <div role="tablist" aria-label="Explanation views" className="flex gap-1 rounded-xl bg-neutral-950/60 p-0.5">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={view === tab.id}
                  aria-label={tab.full}
                  title={tab.full}
                  onClick={tab.onClick}
                  className={[
                    'relative min-h-9 whitespace-nowrap rounded-lg px-3 text-xs',
                    view === tab.id ? 'bg-neutral-700 font-medium text-neutral-50' : 'text-neutral-300',
                  ].join(' ')}
                >
                  {tab.label}
                  {tab.dot && <span aria-hidden="true" className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-tailored" />}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setAllTerms(true)} className="ml-auto min-h-9 whitespace-nowrap rounded-lg px-2 text-xs text-neutral-300">
              All terms
            </button>
          </div>
          <div role="tabpanel" className="min-h-0 flex-1">
            {view === 'explain' && (
              <TermCard
                term={card}
                profile={local}
                held={Boolean(holdValid)}
                emptyText={emptyText}
                related={talk.terms.filter((x) => card?.related?.includes(x.id))}
                onOpen={openTerm}
                onKnew={knew}
                onKeep={keep}
                onResume={() => setHold(null)}
              />
            )}
            {view === 'said' && (
              atEnd ? (
                <Recap talk={talk} profile={local} signals={signals} />
              ) : (
                <JustSaid segments={lastDone ? [lastDone] : []} current={currentSegment} profile={local} />
              )
            )}
            {atEnd && (
              <div hidden={view !== 'questions'} className="h-full">
                <Questions key={`${talkId}:${source}`} talk={talk} profile={local} signals={signals} />
              </div>
            )}
          </div>
        </section>
      </main>

      {settings && (
        <Sheet title="Demo settings" onClose={() => setSettings(false)}>
          <p className="mb-3 text-xs text-neutral-400">
            Compare how the same moment of the talk is explained to different attendees. Switching starts a fresh session.
          </p>
          <a
            href={href('setup')}
            className="mb-3 flex min-h-11 w-full items-center justify-between rounded-xl border border-accent/50 bg-accent/10 px-3 text-sm text-neutral-50"
          >
            {profile ? 'Edit my profile' : 'Set up my own profile'}
            <span aria-hidden="true">›</span>
          </a>
          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 text-xs font-medium uppercase tracking-wide text-neutral-400">View as</legend>
            {[...(profile ? [{ id: 'me', label: 'My profile', short: 'My profile' }] : []), ...PERSONAS].map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={source === p.id}
                onClick={() => {
                  setSource(p.id)
                  setHold(null)
                  setSignals(EMPTY_SIGNALS)
                  setDismissedAt(-1)
                  setSettings(false)
                }}
                className={[
                  'flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm',
                  source === p.id ? 'bg-accent-strong/25 text-neutral-50' : 'bg-neutral-800 text-neutral-200',
                ].join(' ')}
              >
                <span aria-hidden="true" className={['h-2 w-2 rounded-full', source === p.id ? 'bg-tailored' : 'bg-neutral-600'].join(' ')} />
                {p.label}
              </button>
            ))}
          </fieldset>
          <fieldset className="mt-4">
            <legend className="mb-1.5 text-xs font-medium uppercase tracking-wide text-neutral-400">Replay speed</legend>
            <div className="flex gap-1.5">
              {[1, 2, 4].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={clock.speed === s}
                  onClick={() => clock.setSpeed(s)}
                  className={['min-h-11 flex-1 rounded-xl text-sm', clock.speed === s ? 'bg-accent-strong/25 text-neutral-50' : 'bg-neutral-800 text-neutral-200'].join(' ')}
                >
                  {s}×
                </button>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            aria-pressed={captionFirst}
            onClick={() => setCaptionFirst(!captionFirst)}
            className="mt-4 flex min-h-11 w-full items-center justify-between rounded-xl bg-neutral-800 px-3 text-left text-sm"
          >
            <span>
              Caption-first layout
              <span className="block text-xs text-neutral-400">Gives the transcript more room</span>
            </span>
            <span className={captionFirst ? 'text-accent' : 'text-neutral-400'}>{captionFirst ? 'On' : 'Off'}</span>
          </button>
        </Sheet>
      )}

      {allTerms && (
        <Sheet title="All terms in this talk" onClose={() => setAllTerms(false)}>
          <p className="mb-2 text-xs text-neutral-400">
            Terms in your area or that you already know are not pushed as cards, but you can open any of them.
          </p>
          <AllTerms
            talk={talk}
            profile={local}
            t={t}
            onOpen={(id) => {
              openTerm(id)
              setAllTerms(false)
            }}
          />
        </Sheet>
      )}
    </div>
  )
}
