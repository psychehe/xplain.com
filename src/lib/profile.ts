// The attendee profile lives only in this browser's localStorage (design v2, §9).
import { useCallback, useEffect, useState } from 'react'

export type Proactivity = 'low' | 'medium' | 'high'

export type Profile = {
  version: 1
  domains: string[]
  domainFreeText: string
  methods: string[]
  role: string | null
  englishFirst: boolean | null
  glossLang: string | null
  listeningComfort: number | null
  quickCheckKnown: string[]
  goal: string | null
  proactivity: Proactivity
  proactivityTouched: boolean
  supports: { cards: boolean; summaries: boolean; primer: boolean }
  captionFirst: boolean
  knewTerms: string[]
  moreTerms: string[]
  updatedAt: string
}

export const DEFAULT_PROFILE: Profile = {
  version: 1,
  domains: [],
  domainFreeText: '',
  methods: [],
  role: null,
  englishFirst: null,
  glossLang: null,
  listeningComfort: null,
  quickCheckKnown: [],
  goal: null,
  proactivity: 'medium',
  proactivityTouched: false,
  supports: { cards: true, summaries: true, primer: true },
  captionFirst: false,
  knewTerms: [],
  moreTerms: [],
  updatedAt: '',
}

const KEY = 'xt.profile.v1'
const EVENT = 'xt-profile-change'

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<Profile>) }
  } catch {
    return null
  }
}

export function saveProfile(p: Profile) {
  localStorage.setItem(KEY, JSON.stringify({ ...p, updatedAt: new Date().toISOString() }))
  window.dispatchEvent(new Event(EVENT))
}

/** Removes every key this app has written. */
export function deleteAllLocalData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('xt.'))
    .forEach((k) => localStorage.removeItem(k))
  window.dispatchEvent(new Event(EVENT))
}

/** Default proactivity from Q4: lower listening comfort gives a higher default (design v2, §6). */
export function defaultProactivity(p: Profile): Proactivity {
  if (p.englishFirst === false && p.listeningComfort !== null) {
    if (p.listeningComfort <= 2) return 'high'
    if (p.listeningComfort >= 4) return 'low'
  }
  return 'medium'
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile())
  useEffect(() => {
    const sync = () => setProfile(loadProfile())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  const update = useCallback((p: Profile) => saveProfile(p), [])
  return [profile, update] as const
}
