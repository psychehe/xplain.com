// Answer options for the onboarding survey (design v2, §6).
// Domain and method facets follow the CHI 2027 reviewer-matching descriptors
// (chi2027.acm.org, "Finding the Right Reviewers", 2026-05-28). The full CHI 2027
// descriptor list was not public when this was written; entries marked `official`
// are the examples given on that page, the rest are a draft to be replaced.

export type Option = { id: string; label: string; official?: boolean }

export const DOMAINS: Option[] = [
  { id: 'access', label: 'Accessibility', official: true },
  { id: 'health', label: 'Health & Wellbeing', official: true },
  { id: 'learning', label: 'Learning', official: true },
  { id: 'sustain', label: 'Sustainability', official: true },
  { id: 'games', label: 'Games and Play', official: true },
  { id: 'ai', label: 'AI and human–AI interaction' },
  { id: 'social', label: 'Collaboration and social computing' },
  { id: 'vis', label: 'Visualization' },
  { id: 'input', label: 'Interaction techniques and input' },
  { id: 'xr', label: 'Virtual, augmented, and mixed reality' },
  { id: 'fab', label: 'Hardware, fabrication, and materials' },
  { id: 'privacy', label: 'Privacy and security' },
  { id: 'design', label: 'Design practice and theory' },
  { id: 'creative', label: 'Creativity and the arts' },
  { id: 'work', label: 'Work and organizations' },
  { id: 'lang', label: 'Language and communication' },
  { id: 'critical', label: 'Critical, justice, and global perspectives' },
  { id: 'mobility', label: 'Automotive and mobility' },
]

export const METHODS: Option[] = [
  { id: 'qual', label: 'Qualitative research', official: true },
  { id: 'quant', label: 'Quantitative studies', official: true },
  { id: 'experiment', label: 'Controlled experimentation', official: true },
  { id: 'rtd', label: 'Research through design', official: true },
  { id: 'participatory', label: 'Participatory research', official: true },
  { id: 'critical', label: 'Critical approaches', official: true },
  { id: 'modelling', label: 'Computational modelling', official: true },
  { id: 'systems', label: 'Systems building', official: true },
  { id: 'theory', label: 'Theory development', official: true },
]

export const ROLES: Option[] = [
  { id: 'ug', label: 'Undergraduate' },
  { id: 'ms', label: "Master's student" },
  { id: 'phd', label: 'PhD student' },
  { id: 'faculty', label: 'Postdoc or faculty' },
  { id: 'industry', label: 'Industry research' },
  { id: 'practice', label: 'Design or practice' },
  { id: 'other', label: 'Other' },
]

export const GLOSS_LANGUAGES: Option[] = [
  { id: 'zh', label: '中文' },
  { id: 'ja', label: '日本語' },
  { id: 'ko', label: '한국어' },
  { id: 'es', label: 'Español' },
  { id: 'pt', label: 'Português' },
  { id: 'fr', label: 'Français' },
  { id: 'de', label: 'Deutsch' },
  { id: 'it', label: 'Italiano' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'id', label: 'Bahasa Indonesia' },
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'ar', label: 'العربية' },
  { id: 'tr', label: 'Türkçe' },
]

export const GOALS: Option[] = [
  { id: 'outside', label: 'Follow talks outside my area' },
  { id: 'deeper', label: 'Go deeper in my own area' },
  { id: 'methods', label: 'Find methods or tools to use' },
  { id: 'collab', label: 'Find collaborators' },
]

// Q5 quick check: one term per area, yes/no format borrowed from LexTALE.
// `tags` are domain or method ids; knowing a term lowers the distance to those areas.
export const QUICK_CHECK: { term: string; tags: string[] }[] = [
  { term: 'Wizard-of-Oz study', tags: ['rtd', 'ai'] },
  { term: 'mixed-effects model', tags: ['quant', 'experiment'] },
  { term: 'reflexive thematic analysis', tags: ['qual'] },
  { term: "Fitts' law", tags: ['input', 'experiment'] },
  { term: 'haptic retargeting', tags: ['xr'] },
  { term: 'participatory design', tags: ['participatory', 'design'] },
  { term: 'ability-based design', tags: ['access'] },
  { term: 'situated knowledges', tags: ['critical'] },
]

export const labelOf = (list: Option[], id: string | null | undefined) =>
  list.find((o) => o.id === id)?.label ?? ''
