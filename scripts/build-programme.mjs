// Builds a slim, phone-friendly copy of the official CHI programme feed.
// Input: the full feed (CC BY-NC-SA 4.0). Output: public/data/<tag>/index.json and one file per session.
// Usage: node scripts/build-programme.mjs [path/to/feed.json] [tag]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const src = process.argv[2] ?? path.join(here, '../../data/chi2026_latest_2026-12-02.json')
const tag = process.argv[3] ?? 'chi2026'
const outDir = path.join(here, '../public/data', tag)

const feed = JSON.parse(fs.readFileSync(src, 'utf8'))
const paperType = feed.contentTypes.find((t) => t.name === 'Paper')
if (!paperType) throw new Error('No "Paper" content type in feed')

const people = new Map(
  feed.people.map((p) => [p.id, [p.firstName, p.middleInitial, p.lastName].filter(Boolean).join(' ')]),
)
const rooms = new Map(feed.rooms.map((r) => [r.id, r.name]))
const slots = new Map(feed.timeSlots.map((t) => [t.id, t]))
const papers = new Map(feed.contents.filter((c) => c.typeId === paperType.id).map((c) => [c.id, c]))

const sessions = feed.sessions
  .filter((s) => s.contentIds.some((id) => papers.has(id)) && slots.has(s.timeSlotId))
  .map((s) => {
    const slot = slots.get(s.timeSlotId)
    return {
      id: s.id,
      name: s.name,
      start: slot.startDate,
      end: slot.endDate,
      room: rooms.get(s.roomId) ?? '',
      contentIds: s.contentIds.filter((id) => papers.has(id)),
    }
  })
  .sort((a, b) => a.start - b.start || a.name.localeCompare(b.name))

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(path.join(outDir, 's'), { recursive: true })

const index = {
  source: `${feed.conference.shortName} ${feed.conference.year} official programme feed`,
  licence: feed.cc_licence,
  conference: {
    name: feed.conference.fullName,
    year: feed.conference.year,
    location: feed.conference.location,
    timeZone: feed.conference.timeZoneName,
  },
  sessions: sessions.map(({ contentIds, ...s }) => ({
    ...s,
    talks: contentIds.map((id) => papers.get(id).title),
  })),
}
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index))

for (const s of sessions) {
  const detail = {
    id: s.id,
    name: s.name,
    start: s.start,
    end: s.end,
    room: s.room,
    papers: s.contentIds.map((id) => {
      const c = papers.get(id)
      return {
        id: c.id,
        title: c.title,
        abstract: c.abstract ?? '',
        authors: c.authors.map((a) => ({
          name: people.get(a.personId) ?? '',
          institution: a.affiliations?.[0]?.institution ?? '',
        })),
        doi: c.addons?.doi?.url ?? null,
        video: c.addons?.['Presentation Video']?.url ?? null,
      }
    }),
  }
  fs.writeFileSync(path.join(outDir, 's', `${s.id}.json`), JSON.stringify(detail))
}

const bytes = fs.statSync(path.join(outDir, 'index.json')).size
console.log(`${tag}: ${sessions.length} paper sessions, ${papers.size} papers; index ${(bytes / 1024).toFixed(0)} KB`)
