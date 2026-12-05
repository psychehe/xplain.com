import { useState, type ReactNode } from 'react'
import Chip from '../components/Chip'
import { DOMAINS, GLOSS_LANGUAGES, METHODS, QUICK_CHECK } from '../lib/options'
import { DEFAULT_PROFILE, defaultProactivity, type Proactivity, type Profile } from '../lib/profile'
import { navigate } from '../lib/router'

const MAX_DOMAINS = 3

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2.5 border-t border-neutral-800 pt-4">
      <legend className="sr-only">{title}</legend>
      <p className="font-medium">
        <span className="mr-2 text-xs text-neutral-400">Q{n}</span>
        {title}
      </p>
      {hint && <p className="text-xs text-neutral-400">{hint}</p>}
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

export default function Setup({ profile, onSave }: { profile: Profile | null; onSave: (p: Profile) => void }) {
  const [p, setP] = useState<Profile>(profile ?? DEFAULT_PROFILE)
  const set = (patch: Partial<Profile>) =>
    setP((prev) => {
      const next = { ...prev, ...patch }
      return next.proactivityTouched ? next : { ...next, proactivity: defaultProactivity(next) }
    })

  const save = () => {
    onSave(p)
    navigate('/')
  }

  return (
    <form
      className="space-y-5 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div>
        <h1 className="text-xl font-semibold">Your background</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Every question is optional and can be changed later. Your choices adjust the support shown during talks and stay on this device.
        </p>
      </div>

      <Section
        n={1}
        title="Your research areas"
        hint={`Choose up to ${MAX_DOMAINS}. Terms from these areas will not pop up. Segment summaries and after-talk questions take these areas into account.`}
      >
        {DOMAINS.map((o) => {
          const selected = p.domains.includes(o.id)
          return (
            <Chip
              key={o.id}
              selected={selected}
              disabled={!selected && p.domains.length >= MAX_DOMAINS}
              onToggle={() => set({ domains: toggle(p.domains, o.id) })}
            >
              {o.label}
            </Chip>
          )
        })}
      </Section>

      <Section n={2} title="Methods you work with" hint="Method terms you use will not pop up, unless the talk has study details for them; those cards show the details instead of a definition.">
        {METHODS.map((o) => (
          <Chip key={o.id} selected={p.methods.includes(o.id)} onToggle={() => set({ methods: toggle(p.methods, o.id) })}>
            {o.label}
          </Chip>
        ))}
      </Section>

      <Section n={3} title="Is English your first language?">
        <Chip selected={p.englishFirst === true} onToggle={() => set({ englishFirst: p.englishFirst === true ? null : true })}>
          Yes
        </Chip>
        <Chip
          selected={p.englishFirst === false}
          onToggle={() => set({ englishFirst: p.englishFirst === false ? null : false })}
        >
          No
        </Chip>
      </Section>

      {p.englishFirst === false && (
        <>
          <Section n={3.1} title="Short explanations in" hint="This demo provides English and Chinese. The English term remains visible.">
            <Chip selected={p.glossLang === null} onToggle={() => set({ glossLang: null })}>
              English only
            </Chip>
            {GLOSS_LANGUAGES.filter((o) => o.id === 'zh').map((o) => (
              <Chip key={o.id} selected={p.glossLang === o.id} onToggle={() => set({ glossLang: o.id })}>
                {o.label}
              </Chip>
            ))}
          </Section>
          <Section n={3.2} title="How comfortable are you listening to fast academic talks in English?" hint="1 = not at all, 5 = fully">
            {[1, 2, 3, 4, 5].map((v) => (
              <Chip
                key={v}
                selected={p.listeningComfort === v}
                onToggle={() => set({ listeningComfort: p.listeningComfort === v ? null : v })}
              >
                {v}
              </Chip>
            ))}
          </Section>
        </>
      )}

      <Section n={4} title="Quick check" hint="Tap the terms you could explain to a colleague.">
        {QUICK_CHECK.map(({ term }) => (
          <Chip
            key={term}
            selected={p.quickCheckKnown.includes(term)}
            onToggle={() => set({ quickCheckKnown: toggle(p.quickCheckKnown, term) })}
          >
            {term}
          </Chip>
        ))}
      </Section>

      <Section n={5} title="How often should explanations appear?" hint="Low: only when you tap a term.">
        {(['low', 'medium', 'high'] as Proactivity[]).map((v) => (
          <Chip key={v} selected={p.proactivity === v} onToggle={() => set({ proactivity: v, proactivityTouched: true })}>
            {v[0].toUpperCase() + v.slice(1)}
          </Chip>
        ))}
      </Section>

      <Section n={6} title="Support during talks">
        <Chip selected={p.supports.cards} onToggle={() => set({ supports: { ...p.supports, cards: !p.supports.cards } })}>
          Term explanations
        </Chip>
        <Chip
          selected={p.supports.summaries}
          onToggle={() => set({ supports: { ...p.supports, summaries: !p.supports.summaries } })}
        >
          Segment summaries
        </Chip>
        <Chip selected={p.captionFirst} onToggle={() => set({ captionFirst: !p.captionFirst })}>
          I read captions throughout the talk
        </Chip>
      </Section>

      <div className="fixed inset-x-0 bottom-0 border-t border-neutral-800 bg-neutral-950/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-12 flex-1 rounded-xl border border-neutral-700 text-neutral-300"
          >
            Cancel
          </button>
          <button type="submit" className="min-h-12 flex-[2] rounded-xl bg-accent-strong font-medium text-neutral-950">
            Save
          </button>
        </div>
      </div>
    </form>
  )
}
