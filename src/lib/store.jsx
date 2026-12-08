import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { SEED, SEED_VERSION } from '../data/seed'
import { buildSchedule, stayNights } from './schedule'

const KEY = 'japan40:state'
const Ctx = createContext(null)

export const uid = () => Math.random().toString(36).slice(2, 9)

// One-time renames for plans saved before the companion had a name. Only
// touches values still at their old placeholder, so user edits are kept.
function migrate(s) {
  const swap = (v, from, to) => (v === from ? to : v)
  return {
    ...s,
    travelers: (s.travelers || []).map(t => (t.id === 't2' && t.name === 'Best Friend' ? { ...t, name: 'Loup', initials: swap(t.initials, 'BF', 'L') } : t)),
    budget: (s.budget || []).map(b => ({ ...b, label: swap(b.label, 'Best Friend: shopping', 'Loup: shopping') })),
    decisions: (s.decisions || []).map(d => ({ ...d, options: (d.options || []).map(o => ({ ...o, label: swap(o.label, "Friend's surprise", "Loup's surprise") })) })),
  }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!saved || saved.seedVersion !== SEED_VERSION) return structuredClone(SEED)
    // Fill in any top-level collections added after this browser first saved.
    return migrate({ ...structuredClone(SEED), ...saved })
  } catch {
    return structuredClone(SEED)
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
    setState(withLog(migrate({ ...structuredClone(SEED), ...next }), log))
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
