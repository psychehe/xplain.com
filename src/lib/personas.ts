// Preset profiles for the demo (design v2, §12): the same moment of a talk gives different cards.
import { DEFAULT_PROFILE, type Profile } from './profile'

export type Persona = { id: string; label: string; short: string; profile: Profile }

export const PERSONAS: Persona[] = [
  {
    id: 'access-phd',
    label: 'PhD student, accessibility, interviews',
    short: 'Accessibility PhD',
    profile: {
      ...DEFAULT_PROFILE,
      domains: ['access'],
      methods: ['qual'],
      role: 'phd',
      englishFirst: true,
      quickCheckKnown: ['reflexive thematic analysis', 'ability-based design', 'participatory design'],
      goal: 'outside',
    },
  },
  {
    id: 'ml-industry',
    label: 'Industry ML engineer',
    short: 'ML engineer',
    profile: {
      ...DEFAULT_PROFILE,
      domains: ['ai'],
      methods: ['systems', 'modelling', 'quant'],
      role: 'industry',
      englishFirst: true,
      quickCheckKnown: ['mixed-effects model'],
      goal: 'methods',
    },
  },
  {
    id: 'designer-zh',
    label: 'Designer, first language Chinese',
    short: 'Designer · 中文',
    profile: {
      ...DEFAULT_PROFILE,
      domains: ['design'],
      methods: ['rtd', 'participatory'],
      role: 'practice',
      englishFirst: false,
      glossLang: 'zh',
      listeningComfort: 2,
      proactivity: 'high',
      quickCheckKnown: ['participatory design', 'Wizard-of-Oz study'],
      goal: 'outside',
    },
  },
]
