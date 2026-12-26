// Upgrades for plans saved in a browser (or exported) under an older seed.
// Each step runs once per plan and only touches values still at their old
// default, so anything the travelers edited themselves is kept.
// Steps run in order, and later steps assume the shape earlier ones leave, so a
// step must never read a value from SEED that a later step changes again: use the
// frozen values written next to it instead.
import { SEED, NEW_STAYS } from '../data/seed'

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
  for (const [name, step] of [['budget6k', budget6k], ['trip11', trip11], ['united', united], ['stays25', stays25], ['kyotoBooked', kyotoBooked], ['rename', rename], ['tokyoBooked', tokyoBooked]]) {
    if (done.has(name)) continue
    s = { ...step(s), migrations: [...done, name] }
    done.add(name)
  }
  return s
}

// Premium plan (~$12.8k each) → $6k-each plan.
const OLD_BUDGET = { b1: 5200, b2: 750, b3: 1100, b4: 600, b5: 650, b6: 1300, b7: 540, b8: 700, b9: 150, b10: 3380, b11: 900, b12: 800, b13: 1400, b16: 1200 }
const BUDGET6K = { b1: 2400, b8: 450, b10: 1560, b13: 700 } // b1 changes again in `united`; the rest in `trip11`
function budget6k(s) {
  const budget = s.budget.map(b => {
    const key = b.stayId ? 'rate' : 'amount'
    if (OLD_BUDGET[b.id] == null || Number(b[key]) !== OLD_BUDGET[b.id] || b.status !== 'estimate') return b
    const n = seedOf('budget', b.id)
    const label = b.id === 'b1' ? 'Round-trip flights ×2 (JAL nonstop, economy est.)' : n.label
    return { ...b, label, [key]: BUDGET6K[b.id] ?? n[key] }
  })
  const F1_6K = { cabin: 'Economy', alt: 'Premium Economy ≈ $2,600 pp', pricePP: 1200, notes: 'The only nonstop from San Diego. Daily service, 787-9. Economy keeps the trip near $6k each; use miles if you want to upgrade. Times are from JAL\'s published schedule, so verify before booking.' }
  const flights = s.flights.map(f => (f.id === 'f1' && f.pricePP === 2600 && f.cabin === 'Premium Economy' ? { ...f, ...F1_6K } : f))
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
  const R1_6K = 'Economy on the JAL nonstop fits the $6k plan. Price-watch now; fares climb as February fills.'
  const reservations = s.reservations.map(r => (r.id === 'r1' ? { ...r, note: swap(r.note, 'Premium cabins sell out on Feb travel. Price-watch now.', R1_6K) } : r))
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
// What the 11-day plan used (the `united` step moves several of these again).
const T11_ADV_DAY = { ad1: null, ad2: 4, ad3: 6, ad4: 8, ad5: 6, ad6: null, ad7: null }
const T11_RES_DAY = { r1: 0, r2: 1, r3: 4, r4: 5, r5: 7, r6: 9, r7: 2, r8: 2, r9: 2, r10: 2, r11: 4, r12: 5, r13: 6, r14: 6, r15: null, r16: 9, r17: null }
const T11_RES_TEXT = { r6: { note: 'One night before the flight home. Somewhere easy for the Narita train.' }, r11: { opens: '2027-01-26' }, r12: { opens: '2027-01-27' }, r16: { opens: '2027-02-03', deadline: '2027-02-28' } }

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

  // Untouched days are left out: the `united` step fills them with today's defaults.
  const days = {}
  for (const [n, src] of Object.entries(SOURCES)) {
    if (src.every(untouched)) continue
    const parts = src.map(i => s.days?.[i]).filter(Boolean)
    days[n] = { theme: parts[0]?.theme || '', activities: parts.flatMap(p => p.activities || []) }
  }
  for (const [old, into] of Object.entries(DROPPED_INTO)) {
    // Days 3 and 8 keep their index in the `united` plan, so today's default stands in for an untouched one.
    const base = days[into] ?? clone(SEED.days[into])
    if (!untouched(+old)) days[into] = { ...base, activities: [...base.activities, ...s.days[old].activities] }
  }

  const stays = s.trip.stays.map(st => (OLD_STAYS[st.id] === st.nights ? { ...st, nights: SEED.trip.stays.find(x => x.id === st.id).nights } : st))
  const remap = (item, oldDefault, newDefault) => {
    if (item.day == null) return item
    if (oldDefault != null && item.day === oldDefault) return { ...item, day: newDefault ?? null }
    return { ...item, day: OLD_TO_NEW[item.day] ?? null }
  }
  const adventures = s.adventures.map(a => {
    a = remap(a, OLD_ADV_DAY[a.id], T11_ADV_DAY[a.id])
    if (a.id === 'ad6' && a.stats === 'Sun Mar 7, 2027 · start 9:10 AM') a = { ...a, stats: 'Sun Mar 7, 2027 · 3 days after you fly home', top: false }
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
    r = remap(r, OLD_RES_DAY[r.id], T11_RES_DAY[r.id])
    const old = RES_TEXT[r.id]
    if (old) for (const [k, v] of Object.entries(old)) if (r[k] === v) r = { ...r, [k]: T11_RES_TEXT[r.id][k] }
    return r
  })
  const budget = s.budget.map(b => (OLD_AMOUNT[b.id] != null && Number(b.amount) === OLD_AMOUNT[b.id] && b.status === 'estimate'
    ? { ...b, amount: seedOf('budget', b.id).amount } : b))

  return {
    ...s,
    trip: { ...s.trip, returnDate: '2027-03-04', stays },
    days, adventures, reservations, budget,
    flights: s.flights.map(f => (f.id === 'f1' ? { ...f, inbound: swap(f.inbound, 'Mon Mar 8 · ~5:20 PM NRT → same-day SAN', 'Thu Mar 4 · ~5:20 PM NRT → same-day SAN') } : f)),
    accommodations: s.accommodations.map(h => (h.id === 'h13' ? { ...h, why: swap(h.why, 'Finale splurge, a short walk from the Tokyo Marathon finish and Tokyo Station.', 'Finale splurge, a short walk from Tokyo Station for an easy run to Narita.') } : h)),
    prep: s.prep.map(p => (p.id === 'p16' ? { ...p, title: swap(p.title, 'Arrange care for Landis + plant watering, Feb 22 – Mar 8', 'Arrange care for Landis + plant watering, Feb 22 – Mar 4') } : p)),
  }
}

// Booked United flights: Feb 22 – Mar 4 → Sat Feb 20 – Tue Mar 2 (still 9 nights).
// The trip starts two days earlier, so Fuji and the birthday swap places to keep
// the birthday on Feb 24. The booking itself is a fact, so it's added to every plan;
// days and dates are only reshaped on a plan still on the Feb 22 – Mar 4 dates.
const T11_DAY_SIG = { 0: 'ra3ewf', 1: '1ndh6gr', 2: 'hlufv7', 3: '5zq8zf', 4: 'm0zywm', 5: '1vmvb02', 6: '1nz97yx', 7: 'f4h5i3', 8: '12ei29g', 9: '15i79m2', 10: 'p37lqn' }
// New day ← 11-day plan day. It only swaps days 2 and 4, so it also maps old → new.
const U_SOURCE = { 0: 0, 1: 1, 2: 4, 3: 3, 4: 2, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10 }
// Default activities on the flight days. On an edited flight day these are swapped
// for the United ones; anything the travelers added is kept.
const T11_FLIGHT_ACTS = {
  0: ['JAL JL65 · SAN → Narita (proposed)', 'Sleep on Tokyo time'],
  1: ['Land at Narita · immigration with Visit Japan Web QR', 'Narita Express or Skyliner into the city · check in', 'First-night ramen or yakitori counter near the hotel'],
  10: ['Tsukiji Outer Market breakfast', 'Head to Narita (allow 90 min)', 'JAL JL66 · Narita → SAN (proposed)'],
}
const U_RES_TEXT = {
  r3: { note: 'Top Fuji-view rooms book out months ahead.' },
  r6: { note: 'One night before the flight home. Somewhere easy for the Narita train.' },
  r11: { opens: '2027-01-26' },
  r12: { opens: '2027-01-27', deadline: '2027-02-20' },
  r16: { opens: '2027-02-03', deadline: '2027-02-28' },
}
const U_PREP = {
  p6: { due: '2027-02-20' }, p7: { due: '2027-02-23' }, p8: { due: '2027-02-20' }, p10: { due: '2027-02-20' },
  p12: { due: '2027-02-20' }, p14: { due: '2027-02-20' }, p15: { due: '2027-02-20' },
  p9: { title: 'Apps: smartEX, GO (taxi), Tabelog, Google Translate (offline JP), NAVITIME' },
  p16: { title: 'Arrange care for Landis + plant watering, Feb 22 – Mar 4' },
}
// Swap each listed field back to today's seed value if it still holds the old default.
const swapFields = (item, col, old) => {
  if (!old) return item
  const n = seedOf(col, item.id)
  for (const [k, v] of Object.entries(old)) if (item[k] === v) item = { ...item, [k]: n[k] }
  return item
}
const insertAfter = (list, afterId, item) => {
  if (list.some(x => x.id === item.id)) return list
  const i = list.findIndex(x => x.id === afterId)
  return i < 0 ? [...list, item] : [...list.slice(0, i + 1), item, ...list.slice(i + 1)]
}

function united(s) {
  const onOldDates = s.trip.departDate === '2027-02-22' && s.trip.returnDate === '2027-03-04'
  let { trip, days, adventures, reservations, prep } = s

  if (onOldDates) {
    const untouched = i => !s.days?.[i] || daySig(s.days[i]) === T11_DAY_SIG[i]
    days = {}
    for (const [n, o] of Object.entries(U_SOURCE)) {
      if (untouched(o)) { days[n] = clone(SEED.days[n]); continue }
      const mine = s.days[o]
      days[n] = T11_FLIGHT_ACTS[n]
        ? { theme: mine.theme, activities: [...clone(SEED.days[n].activities), ...(mine.activities || []).filter(a => !T11_FLIGHT_ACTS[n].includes(a.title))] }
        : mine
    }
    trip = { ...s.trip, departDate: SEED.trip.departDate, returnDate: SEED.trip.returnDate }
    const remap = (item, oldDefault, col) => {
      if (item.day == null) return item
      if (item.day === oldDefault) return { ...item, day: seedOf(col, item.id).day }
      return { ...item, day: U_SOURCE[item.day] ?? null }
    }
    adventures = s.adventures.map(a => remap(a, T11_ADV_DAY[a.id], 'adventures'))
    reservations = s.reservations.map(r => swapFields(remap(r, T11_RES_DAY[r.id], 'reservations'), 'reservations', U_RES_TEXT[r.id]))
    prep = s.prep.map(p => swapFields(p, 'prep', U_PREP[p.id]))
  } else {
    // A plan on custom dates keeps its dates and days; only the date-free wording changes.
    prep = s.prep.map(p => (p.id === 'p9' ? swapFields(p, 'prep', U_PREP.p9) : p))
  }

  // The booking: Paul's ticket is paid; Loup's is still to book. Any confirmation number typed in is kept.
  const r1 = seedOf('reservations', 'r1')
  reservations = insertAfter(reservations.map(r => (r.id === 'r1' ? { ...r, ...pick(r1, ['title', 'status', 'opens', 'deadline', 'link', 'note']) } : r)),
    'r1', clone(seedOf('reservations', 'r18')))
  const b1 = seedOf('budget', 'b1')
  const budget = insertAfter(s.budget.map(b => (b.id === 'b1' ? { ...b, ...pick(b1, ['label', 'amount', 'split', 'paidBy', 'status']) } : b)), 'b1', clone(seedOf('budget', 'b18')))
  const F1_T11_NOTES = 'The only nonstop from San Diego. Daily service, 787-9. Economy keeps the trip near $6k each; use miles if you want to upgrade. Times are from JAL\'s published schedule, so verify before booking.'
  const flights = [
    ...(s.flights.some(f => f.id === 'f6') ? [] : [clone(seedOf('flights', 'f6'))]),
    ...s.flights.map(f => {
      if (f.id === 'f1') return { ...f, fav: false, status: f.status === 'shortlist' ? 'idea' : f.status, notes: swap(f.notes, F1_T11_NOTES, seedOf('flights', 'f1').notes) }
      if (f.id === 'f4') return { ...f, notes: swap(f.notes, 'Good award availability with Aeroplan or United miles.', seedOf('flights', 'f4').notes) }
      return f
    }),
  ]
  prep = [...prep]
  prep = insertAfter(insertAfter(prep, 'p15', clone(seedOf('prep', 'p19'))), 'p19', clone(seedOf('prep', 'p20')))

  return {
    ...s,
    trip, days, reservations, budget, flights, prep,
    adventures: adventures.map(a => (a.id === 'ad6' ? { ...a, stats: swap(a.stats, 'Sun Mar 7, 2027 · 3 days after you fly home', seedOf('adventures', 'ad6').stats) } : a)),
    experiences: s.experiences.map(e => {
      if (e.id === 'e2') return { ...e, why: swap(e.why, 'A seasonal multi-course meal. Early March means spring vegetables and sakura-themed courses.', seedOf('experiences', 'e2').why) }
      if (e.id === 's8') return { ...e, tip: swap(e.tip, 'Arrive by 6:30 PM for a spot.', seedOf('experiences', 's8').tip) }
      return e
    }),
    accommodations: s.accommodations.map(h => (h.id === 'h13' ? { ...h, why: swap(h.why, 'Finale splurge, a short walk from Tokyo Station for an easy run to Narita.', seedOf('accommodations', 'h13').why) } : h)),
    decisions: s.decisions.map(d => {
      if (d.id === 'd1') return { ...d, note: swap(d.note, 'Turning it on recalculates every stay, check-in and transfer.', seedOf('decisions', 'd1').note) }
      if (d.id === 'd2' && !d.decided) return { ...d, decided: 'y', note: d.note || seedOf('decisions', 'd2').note }
      return d
    }),
    links: (s.links || []).map(l => (l.label === 'JAL US schedules' ? { ...SEED.links.find(x => x.label === 'United · My trips') } : l)),
    changelog: (s.changelog || []).some(c => c.id === 'c-united') ? s.changelog : [clone(SEED.changelog.find(c => c.id === 'c-united')), ...(s.changelog || [])],
  }
}

// Dec 25 lodging search: add the Airbnb and hotel shortlist, make the top pick per stay the
// favorite, and set the nightly budget estimates to those picks' real prices.
const OLD_STAY_RATE = { b2: 210, b4: 180, b5: 180, b6: 250 }
const OLD_FAVS = ['h11', 'h15', 'h17', 'h18']
function stays25(s) {
  const h15 = seedOf('accommodations', 'h15')
  const accommodations = s.accommodations.map(h => {
    if (h.id === 'h15' && h.name === 'Tokyu Stay Shibuya' && Number(h.rate) === 210) h = { ...h, ...pick(h15, ['name', 'rate', 'why', 'kind', 'rating']) }
    if (h.id === 'h18') h = { ...h, why: swap(h.why, 'Rooftop park and Shibuya on the doorstep for the last two nights. Stylish without the luxury price.', seedOf('accommodations', 'h18').why) }
    if (OLD_FAVS.includes(h.id) && h.fav && h.status === 'shortlist') h = { ...h, fav: false }
    return h
  })
  const added = NEW_STAYS.filter(n => !accommodations.some(h => h.id === n.id)).map(clone)
  const budget = s.budget.map(b => (OLD_STAY_RATE[b.id] != null && Number(b.rate) === OLD_STAY_RATE[b.id] && b.status === 'estimate'
    ? { ...b, rate: seedOf('budget', b.id).rate } : b))
  return { ...s, accommodations: [...accommodations, ...added], budget }
}

// Paul booked the Kyoto Airbnb (K's Villa Matsumi) on Dec 25: a fact, so it applies to every plan.
// Confirmation numbers someone typed in are kept.
function kyotoBooked(s) {
  const patch = (list, col, id, keys) => list.map(x => (x.id === id ? { ...x, ...pick(seedOf(col, id), keys) } : x))
  let accommodations = patch(s.accommodations, 'accommodations', 'h24', ['name', 'type', 'rate', 'status', 'fav', 'why'])
  if (!accommodations.some(h => h.id === 'h24')) accommodations = [...accommodations, clone(seedOf('accommodations', 'h24'))]
  const reservations = patch(s.reservations, 'reservations', 'r4', ['title', 'status', 'deadline', 'owner', 'link', 'note'])
  const budget = patch(s.budget, 'budget', 'b4', ['label', 'rate', 'split', 'paidBy', 'status'])
  const OLD_D5 = 'Check in, then walk the Kamo River to Demachiyanagi'
  const fresh = SEED.days[5].activities[1]
  const d5 = s.trip.departDate === SEED.trip.departDate ? s.days?.[5] : null // day 5 is Kyoto arrival only on the booked dates
  const days = d5 ? { ...s.days, 5: { ...d5, activities: d5.activities.map(a => (a.title === OLD_D5 ? { ...a, title: fresh.title, note: fresh.note } : a)) } } : s.days
  const decisions = s.decisions.map(d => (d.id === 'd5' && !d.decided ? { ...d, decided: 'machiya', note: d.note || seedOf('decisions', 'd5').note } : d))
  const changelog = (s.changelog || []).some(c => c.id === 'c-kyoto') ? s.changelog : [clone(SEED.changelog.find(c => c.id === 'c-kyoto')), ...(s.changelog || [])]
  return { ...s, accommodations, reservations, budget, days, decisions, changelog }
}

// New name for the app (Dec 25): only replaces the old default title.
function rename(s) {
  return { ...s, trip: { ...s.trip, title: swap(s.trip.title, 'JAPAN 40', SEED.trip.title) } }
}

// Dec 26: Paul booked the Shimokitazawa Airbnb (Feb 21–25), a fact for every plan, and Loup's two
// picks join the ideas list. Text a person changed is kept: notes and labels move only from the
// old default, the Tokyo budget keeps whatever nightly rate is there, and an open decision is
// settled only if nobody had decided it yet.
const OLD_R3 = 'Top Fuji-view rooms book out months ahead. With the new dates the ryokan night would be Feb 24, the birthday night.'
const OLD_D1 = 'Turning it on recalculates every stay, check-in and transfer. With the United dates the ryokan night lands on Feb 24, the birthday.'
const OLD_DAY1 = {
  'Keikyu or Limousine Bus to Shibuya · check in': [1, 'About 45 min. A taxi is an easy fallback with bags and jet lag.'],
  'First-night ramen or yakitori counter near the hotel': [3, null],
}
function tokyoBooked(s) {
  const patch = (list, col, id, keys) => list.map(x => (x.id === id ? { ...x, ...pick(seedOf(col, id), keys) } : x))
  let accommodations = patch(s.accommodations, 'accommodations', 'h19', ['status', 'fav', 'why'])
  for (const id of ['h19', 'h34', 'h35']) {
    if (accommodations.some(h => h.id === id)) continue
    const add = clone(seedOf('accommodations', id))
    const at = accommodations.findLastIndex(h => h.stayId === add.stayId) // keep each city's options together
    accommodations = at < 0 ? [...accommodations, add] : [...accommodations.slice(0, at + 1), add, ...accommodations.slice(at + 1)]
  }
  const reservations = patch(s.reservations, 'reservations', 'r2', ['title', 'status', 'deadline', 'owner', 'link', 'note'])
    .map(r => (r.id === 'r3' ? { ...r, note: swap(r.note, OLD_R3, seedOf('reservations', 'r3').note) } : r))
  const budget = s.budget.map(b => (b.id === 'b2' ? { ...b, label: swap(b.label, 'Tokyo · first stay', seedOf('budget', 'b2').label), status: b.status === 'paid' ? 'paid' : 'booked', paidBy: b.paidBy || 't1' } : b))
  const decisions = s.decisions.map(d => {
    if (d.id === 'd3' && !d.decided) return { ...d, decided: 'shimo', note: d.note || seedOf('decisions', 'd3').note }
    if (d.id === 'd1') return { ...d, note: swap(d.note, OLD_D1, seedOf('decisions', 'd1').note) }
    return d
  })
  const d1 = s.trip.departDate === SEED.trip.departDate ? s.days?.[1] : null // day 1 is arrival only on the booked dates
  const days = d1 ? { ...s.days, 1: { ...d1, activities: d1.activities.map(a => {
    const old = OLD_DAY1[a.title]
    if (!old) return a
    const fresh = SEED.days[1].activities[old[0]]
    return { ...a, title: fresh.title, note: old[1] == null ? a.note : swap(a.note, old[1], fresh.note) }
  }) } } : s.days
  let changelog = s.changelog || []
  for (const id of ['c-tokyo', 'c-loup-picks']) if (!changelog.some(c => c.id === id)) changelog = [clone(SEED.changelog.find(c => c.id === id)), ...changelog]
  return { ...s, accommodations, reservations, budget, decisions, days, changelog }
}
