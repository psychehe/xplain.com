// Loads the slim programme files produced by scripts/build-programme.mjs.

export type SessionSummary = {
  id: number
  name: string
  start: number
  end: number
  room: string
  talks: string[]
}

export type ProgrammeIndex = {
  source: string
  licence: string
  conference: { name: string; year: number; location: string; timeZone: string }
  sessions: SessionSummary[]
}

export type Paper = {
  id: number
  title: string
  abstract: string
  authors: { name: string; institution: string }[]
  doi: string | null
  video: string | null
}

export type SessionDetail = Omit<SessionSummary, 'talks'> & { papers: Paper[] }

export const PROGRAMME_TAG = 'chi2026'
const base = `${import.meta.env.BASE_URL}data/${PROGRAMME_TAG}`

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`)
  return (await res.json()) as T
}

let indexPromise: Promise<ProgrammeIndex> | null = null
export const loadIndex = () => (indexPromise ??= getJson<ProgrammeIndex>(`${base}/index.json`))
export const loadSession = (id: number) => getJson<SessionDetail>(`${base}/s/${id}.json`)

export function dayKey(ms: number, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms)
}

export function dayLabel(ms: number, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).format(ms)
}

export function timeRange(start: number, end: number, timeZone: string) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' })
  return `${f.format(start)}–${f.format(end)}`
}
