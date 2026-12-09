// Upgrades for plans saved in a browser (or exported) under an older seed.
// Each step runs once per plan and only touches values still at their old
// default, so anything the travelers edited themselves is kept.
import { SEED } from '../data/seed'

const swap = (v, from, to) => (v === from ? to : v)
const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]))
const seedOf = (col, id) => SEED[col].find(x => x.id === id)
const clone = v => structuredClone(v)

export function migrate(s) {
  s = {
    ...s,
    settings: { ...SEED.settings, ...s.settings },
    travelers: (s.travelers || []).map(t => (t.id === 't2' && t.name === 'Best Friend' ? { ...t, name: 'Loup', initials: swap(t.initials, 'BF', 'L') } : t)),
    budget: (s.budget || []).map(b => ({ ...b, label: swap(b.label, 'Best Friend: shopping', 'Loup: shopping') })),
    decisions: (s.decisions || []).map(d => ({ ...d, options: (d.options || []).map(o => ({ ...o, label: swap(o.label, "Friend's surprise", "Loup's surprise") })) })),
  }
  const done = new Set(s.migrations || [])
  for (const [name, step] of [['budget6k', budget6k], ['trip11', trip11]]) {
    if (done.has(name)) continue
    s = { ...step(s), migrations: [...done, name] }
    done.add(name)
  }
  return s
}

// Premium plan (~$12.8k each) → $6k-each plan.
const OLD_BUDGET = { b1: 5200, b2: 750, b3: 1100, b4: 600, b5: 650, b6: 1300, b7: 540, b8: 700, b9: 150, b10: 3380, b11: 900, b12: 800, b13: 1400, b16: 1200 }
const BUDGET6K = { b8: 450, b10: 1560, b13: 700 } // these lines changed again for the 11-day trip
function budget6k(s) {
  const budget = s.budget.map(b => {
    const key = b.stayId ? 'rate' : 'amount'
    if (OLD_BUDGET[b.id] == null || Number(b[key]) !== OLD_BUDGET[b.id] || b.status !== 'estimate') return b
    const n = seedOf('budget', b.id)
    return { ...b, label: n.label, [key]: BUDGET6K[b.id] ?? n[key] }
  })
  const flights = s.flights.map(f => (f.id === 'f1' && f.pricePP === 2600 && f.cabin === 'Premium Economy'
    ? { ...f, ...pick(seedOf('flights', 'f1'), ['cabin', 'alt', 'pricePP', 'notes']) } : f))
  const demote = ['h1', 'h5', 'h7', 'h10', 'h13']
  const added = SEED.accommodations.filter(h => ['h15', 'h16', 'h17', 'h18'].includes(h.id) && !s.accommodations.some(x => x.id === h.id))
  const accommodations = [...added, ...s.accommodations.map(h => {
    if (demote.includes(h.id) && h.status === 'shortlist' && h.fav) return { ...h, status: 'idea', fav: false }
    if (h.id === 'h11' && h.status === 'idea' && !h.fav) return { ...h, status: 'shortlist', fav: true }
    return h
  })]
  const decisions = s.decisions.map(d => {
    if (d.id === 'd2' && !d.options.some(o => o.id === 'y')) return { ...d, options: [{ id: 'y', label: 'Economy (fits $6k)' }, ...d.options] }
    if (d.id === 'd3') return { ...d, options: d.options.map(o => ({ ...o, label: swap(o.label, 'Shibuya-Harajuku (Trunk)', 'Shibuya (Tokyu Stay)') })) }
    return d
  })
  const reservations = s.reservations.map(r => (r.id === 'r1' ? { ...r, note: swap(r.note, 'Premium cabins sell out on Feb travel. Price-watch now.', seedOf('reservations', 'r1').note) } : r))
  return { ...s, budget, flights, accommodations, decisions, reservations }
}

// 15 days (Feb 22 – Mar 8, 13 nights) → 11 days (Feb 22 – Mar 4, 9 nights).
// Fingerprints of the original 15 day plans, to tell untouched days from edited ones.
const OLD_DAY_SIG = { 0: 'ra3ewf', 1: '1ndh6gr', 2: 'hlufv7', 3: '5zq8zf', 4: '53op5l', 5: 'm0zywm', 6: '1vmvb02', 7: '2x4m6b', 8: 'fvci71', 9: 'xp03tz', 10: '12ei29g', 11: '1luh2xa', 12: 'r2sp3l', 13: '17y3rz4', 14: 'p37lqn' }
// New day ← old day(s). Old days 4 (Takao) and 11 (Osaka neighborhoods) are dropped.
const SOURCES = { 0: [0], 1: [1], 2: [2], 3: [3], 4: [5], 5: [6], 6: [7, 8], 7: [9], 8: [10], 9: [12, 13], 10: [14] }
const DROPPED_INTO = { 4: 3, 11: 8 } // if the user had edited a dropped day, keep its activities here
const OLD_TO_NEW = { 0: 0, 1: 1, 2: 2, 3: 3, 5: 4, 6: 5, 7: 6, 8: 6, 9: 7, 10: 8, 12: 9, 13: 9, 14: 10 }
const OLD_ADV_DAY = { ad1: 4, ad2: 5, ad3: 8, ad4: 10, ad5: 7, ad6: 13, ad7: 12 }
const OLD_RES_DAY = { r1: 0, r2: 1, r3: 5, r4: 6, r5: 9, r6: 12, r7: 2, r8: 2, r9: 2, r10: 2, r11: 5, r12: 6, r13: 7, r14: 8, r15: 11, r16: 12, r17: 12 }
const OLD_STAYS = { tokyo1: 5, kyoto: 3, osaka: 3, tokyo2: 2 }
const OLD_AMOUNT = { b8: 450, b10: 1560, b13: 700, b14: 320 }

export function daySig(day) {
  const str = JSON.stringify([day.theme, ...(day.activities || []).map(a => [a.time, a.title, a.type, a.note])])
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0
  return h.toString(36)
}

function trip11(s) {
  // Only reshape a trip still on the original dates; a customized trip is left alone.
  if (s.trip.departDate !== '2027-02-22' || s.trip.returnDate !== '2027-03-08') return s
  const untouched = i => !s.days?.[i] || daySig(s.days[i]) === OLD_DAY_SIG[i]

  const days = {}
  for (const [n, src] of Object.entries(SOURCES)) {
    if (src.every(untouched)) { days[n] = clone(SEED.days[n]); continue }
    const parts = src.map(i => s.days?.[i]).filter(Boolean)
    days[n] = { theme: parts[0]?.theme || SEED.days[n].theme, activities: parts.flatMap(p => p.activities || []) }
  }
  for (const [old, into] of Object.entries(DROPPED_INTO)) {
    if (!untouched(+old)) days[into] = { ...days[into], activities: [...days[into].activities, ...s.days[old].activities] }
  }

  const stays = s.trip.stays.map(st => (OLD_STAYS[st.id] === st.nights ? { ...st, nights: SEED.trip.stays.find(x => x.id === st.id).nights } : st))
  const remap = (item, oldDefault, col) => {
    if (item.day == null) return item
    if (oldDefault != null && item.day === oldDefault) return { ...item, day: seedOf(col, item.id).day }
    return { ...item, day: OLD_TO_NEW[item.day] ?? null }
  }
  const adventures = s.adventures.map(a => {
    a = remap(a, OLD_ADV_DAY[a.id], 'adventures')
    if (a.id === 'ad6' && a.stats === 'Sun Mar 7, 2027 · start 9:10 AM') a = { ...a, ...pick(seedOf('adventures', 'ad6'), ['stats', 'top']) }
    if (a.id === 'ad6' && !a.date) a = { ...a, date: '2027-03-07' } // fixed-date event: the ideas tray hides it outside the trip
    return a
  })
  const RES_TEXT = {
    r6: { note: 'Marathon weekend, so book early.' },
    r11: { opens: '2027-01-27' },
    r12: { opens: '2027-01-28' },
    r16: { opens: '2027-02-06', deadline: '2027-03-01' },
  }
  const reservations = s.reservations.map(r => {
    r = remap(r, OLD_RES_DAY[r.id], 'reservations')
    const old = RES_TEXT[r.id]
    if (old) for (const [k, v] of Object.entries(old)) if (r[k] === v) r = { ...r, [k]: seedOf('reservations', r.id)[k] }
    return r
  })
  const budget = s.budget.map(b => (OLD_AMOUNT[b.id] != null && Number(b.amount) === OLD_AMOUNT[b.id] && b.status === 'estimate'
    ? { ...b, amount: seedOf('budget', b.id).amount } : b))

  return {
    ...s,
    trip: { ...s.trip, returnDate: SEED.trip.returnDate, stays },
    days, adventures, reservations, budget,
    flights: s.flights.map(f => (f.id === 'f1' ? { ...f, inbound: swap(f.inbound, 'Mon Mar 8 · ~5:20 PM NRT → same-day SAN', seedOf('flights', 'f1').inbound) } : f)),
    accommodations: s.accommodations.map(h => (h.id === 'h13' ? { ...h, why: swap(h.why, 'Finale splurge, a short walk from the Tokyo Marathon finish and Tokyo Station.', seedOf('accommodations', 'h13').why) } : h)),
    prep: s.prep.map(p => (p.id === 'p16' ? { ...p, title: swap(p.title, 'Arrange care for Landis + plant watering, Feb 22 – Mar 8', seedOf('prep', 'p16').title) } : p)),
  }
}
