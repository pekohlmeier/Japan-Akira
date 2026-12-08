import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { SEED, SEED_VERSION } from '../data/seed'
import { buildSchedule, stayNights } from './schedule'

const KEY = 'japan40:state'
const Ctx = createContext(null)

export const uid = () => Math.random().toString(36).slice(2, 9)

// Upgrades for plans saved under an older seed. Each step only touches values
// still at their old default, so anything the travelers edited is kept.
const swap = (v, from, to) => (v === from ? to : v)
function migrate(s) {
  s = {
    ...s,
    settings: { ...SEED.settings, ...s.settings },
    travelers: (s.travelers || []).map(t => (t.id === 't2' && t.name === 'Best Friend' ? { ...t, name: 'Loup', initials: swap(t.initials, 'BF', 'L') } : t)),
    budget: (s.budget || []).map(b => ({ ...b, label: swap(b.label, 'Best Friend: shopping', 'Loup: shopping') })),
    decisions: (s.decisions || []).map(d => ({ ...d, options: (d.options || []).map(o => ({ ...o, label: swap(o.label, "Friend's surprise", "Loup's surprise") })) })),
  }
  return (s.migrations || []).includes('budget6k') ? s : budget6k(s)
}

// Premium plan (~$12.8k each) → $6k-each plan. Runs once per saved plan.
const OLD_BUDGET = { b1: 5200, b2: 750, b3: 1100, b4: 600, b5: 650, b6: 1300, b7: 540, b8: 700, b9: 150, b10: 3380, b11: 900, b12: 800, b13: 1400, b16: 1200 }
function budget6k(s) {
  const seedOf = (col, id) => SEED[col].find(x => x.id === id)
  const budget = s.budget.map(b => {
    const key = b.stayId ? 'rate' : 'amount'
    if (OLD_BUDGET[b.id] == null || Number(b[key]) !== OLD_BUDGET[b.id] || b.status !== 'estimate') return b
    const n = seedOf('budget', b.id)
    return { ...b, label: n.label, [key]: n[key] }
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
  return { ...s, budget, flights, accommodations, decisions, reservations, migrations: [...(s.migrations || []), 'budget6k'] }
}
const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]))

function load() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null')
  } catch {
    return structuredClone(SEED)
  }
  if (!saved || saved.seedVersion !== SEED_VERSION) return structuredClone(SEED)
  // Fill in any top-level collections added after this browser first saved.
  const merged = { ...structuredClone(SEED), ...saved, migrations: saved.migrations || [] }
  try {
    return migrate(merged)
  } catch (e) {
    // Never fall back to a blank plan because an upgrade failed: keep their data.
    console.error('Plan upgrade failed; keeping the saved plan as is.', e)
    return merged
  }
}

function setIn(obj, path, value) {
  const keys = Array.isArray(path) ? path : path.split('.')
  const clone = Array.isArray(obj) ? [...obj] : { ...obj }
  if (keys.length === 1) { clone[keys[0]] = value; return clone }
  clone[keys[0]] = setIn(obj[keys[0]] ?? {}, keys.slice(1), value)
  return clone
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* quota */ }
  }, [state])

  const withLog = (s, text) => {
    if (!text) return s
    const entry = { id: uid(), at: Date.now(), who: s.settings.me, text }
    return { ...s, changelog: [entry, ...(s.changelog || [])].slice(0, 150) }
  }

  const set = useCallback((path, value, log) => {
    setState(s => withLog(setIn(s, path, value), log))
  }, [])

  const addItem = useCallback((col, item, log) => {
    const withId = { id: uid(), ...item }
    setState(s => withLog({ ...s, [col]: [...(s[col] || []), withId] }, log))
    return withId.id
  }, [])

  const updateItem = useCallback((col, id, patch, log) => {
    setState(s => withLog({ ...s, [col]: s[col].map(x => (x.id === id ? { ...x, ...patch } : x)) }, log))
  }, [])

  const removeItem = useCallback((col, id, log) => {
    setState(s => withLog({ ...s, [col]: s[col].filter(x => x.id !== id) }, log))
  }, [])

  const replaceAll = useCallback((next, log) => {
    setState(withLog(migrate({ ...structuredClone(SEED), ...next, migrations: next.migrations || [] }), log))
  }, [])

  const reset = useCallback(() => setState(structuredClone(SEED)), [])

  const schedule = useMemo(() => buildSchedule(state.trip), [state.trip])

  const budget = useMemo(() => computeBudget(state, schedule), [state, schedule])

  const traveler = id => state.travelers.find(t => t.id === id)
  const me = traveler(state.settings.me)

  const value = { state, set, addItem, updateItem, removeItem, replaceAll, reset, schedule, budget, traveler, me }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// ── Budget math ────────────────────────────────────────────────────────────
export function lineAmount(item, schedule) {
  if (item.stayId) {
    const n = stayNights(schedule, item.stayId)
    return n * (Number(item.rate) || 0)
  }
  return Number(item.amount) || 0
}

export function computeBudget(state, schedule) {
  const [a, b] = state.travelers.map(t => t.id)
  const per = { [a]: 0, [b]: 0 }
  const paid = { [a]: 0, [b]: 0 }
  const byCat = {}
  let total = 0, committed = 0
  for (const item of state.budget) {
    const amt = lineAmount(item, schedule)
    if (item.stayId && !schedule.stays.some(s => s.id === item.stayId)) continue
    if (item.category === 'Settlement') continue // repayments move money between you; they aren't trip cost
    total += amt
    if (item.status === 'paid' || item.status === 'booked') committed += amt
    byCat[item.category] = (byCat[item.category] || 0) + amt
    if (item.split === a) per[a] += amt
    else if (item.split === b) per[b] += amt
    else { per[a] += amt / 2; per[b] += amt / 2 }
  }
  for (const item of state.budget) {
    if (item.stayId && !schedule.stays.some(s => s.id === item.stayId)) continue
    if (item.paidBy && (item.status === 'paid' || item.status === 'booked')) paid[item.paidBy] += lineAmount(item, schedule)
  }
  // Settle-up: how much each person has fronted vs. their share of what's been paid.
  const paidItems = state.budget.filter(i => i.paidBy && (i.status === 'paid' || i.status === 'booked')
    && !(i.stayId && !schedule.stays.some(s => s.id === i.stayId)))
  const share = { [a]: 0, [b]: 0 }
  for (const item of paidItems) {
    const amt = lineAmount(item, schedule)
    if (item.split === a) share[a] += amt
    else if (item.split === b) share[b] += amt
    else { share[a] += amt / 2; share[b] += amt / 2 }
  }
  const owes = paid[a] - share[a] // >0 means b owes a
  return { total, committed, per, paid, byCat, owes, ids: [a, b] }
}
