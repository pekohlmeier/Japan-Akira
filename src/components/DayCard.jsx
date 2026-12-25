import { useState } from 'react'
import {
  TrainFront, Eye, Utensils, Mountain, Music, Landmark, FlaskConical, Activity, Waves, Cake,
  GripVertical, Minus, Plus, Ticket, Plane, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { uid } from '../lib/store'
import { CITIES, fmtDate } from '../lib/schedule'
import { CityBadge, Editable, IconBtn, STATUSES } from './ui'

export const TYPES = {
  move:      { icon: TrainFront,   label: 'Transfer' },
  see:       { icon: Eye,          label: 'View' },
  eat:       { icon: Utensils,     label: 'Food' },
  adventure: { icon: Mountain,     label: 'Hike' },
  run:       { icon: Activity,     label: 'Run' },
  music:     { icon: Music,        label: 'Music' },
  culture:   { icon: Landmark,     label: 'Museum' },
  science:   { icon: FlaskConical, label: 'Science' },
  rest:      { icon: Waves,        label: 'Onsen' },
  celebrate: { icon: Cake,         label: 'Celebrate' },
}
export const IDEA_MIME = 'application/x-japan40-idea'

// "7:00 AM" → "07:00"; anything else ("In flight", "Evening") is shown as typed.
export function to24(t) {
  const m = (t || '').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!m) return t
  const h = (+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)
  return `${String(h).padStart(2, '0')}:${m[2]}`
}

// Attach each of the day's reservations to the activity that shares the most words with it.
const STOP = new Set(['tokyo', 'kyoto', 'osaka', 'stay', 'nights', 'night', 'first', 'finale', 'with', 'tickets', 'ticket', 'slot', 'show', 'book', 'seats', 'reserved', 'visit', 'then', 'from', 'into'])
const words = s => (s || '').toLowerCase().match(/[a-z0-9]{4,}/g)?.filter(w => !STOP.has(w)) || []
export function matchReservations(acts, reservations) {
  const byAct = {}, loose = []
  for (const r of reservations) {
    const rw = words(r.title)
    let best = null, score = 0
    for (const a of acts) {
      const aw = new Set(words(a.title))
      const sc = rw.filter(w => aw.has(w)).length
      if (sc > score) { score = sc; best = a.id }
    }
    if (best) (byAct[best] ||= []).push(r); else loose.push(r)
  }
  return { byAct, loose }
}
const shortTitle = t => t.split(/[·(:/]| or /)[0].trim().split(' ').slice(0, 3).join(' ')

// Reorder a list by dragging its grip, or with ↑/↓ on the focused grip.
export function useReorder(items, onReorder) {
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const move = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return
    const next = [...items]
    const [it] = next.splice(from, 1)
    next.splice(to, 0, it)
    onReorder(next)
  }
  const rowProps = i => ({
    draggable: drag === i,
    onDragStart: e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)) },
    onDragOver: e => { if (drag !== null) { e.preventDefault(); setOver(i) } },
    onDrop: e => { if (drag !== null) { e.preventDefault(); e.stopPropagation(); move(drag, i) } setDrag(null); setOver(null) },
    onDragEnd: () => { setDrag(null); setOver(null) },
    'data-over': over === i && drag !== null && drag !== i ? 'true' : undefined,
  })
  const gripProps = (i, label) => ({
    onPointerDown: () => setDrag(i),
    onPointerUp: () => setDrag(null),
    onKeyDown: e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); move(i, i - 1) }
      if (e.key === 'ArrowDown') { e.preventDefault(); move(i, i + 1) }
    },
    'aria-label': `Reorder ${label}. Use arrow keys.`,
    title: 'Drag, or focus and use ↑ ↓',
  })
  return { rowProps, gripProps }
}

export default function DayCard({ day, plan, onSave, leg, reservations, birthdayName, onPrev, onNext, onOpenReservations, onDropIdea }) {
  const [dropping, setDropping] = useState(false)
  const label = `Day ${day.index + 1} (${fmtDate(day.date, { month: 'short', day: 'numeric' })})`
  const acts = plan.activities || []
  const { rowProps, gripProps } = useReorder(acts, next => onSave({ ...plan, activities: next }, `Reordered ${label}`))
  const upd = (id, patch, log) => onSave({ ...plan, activities: acts.map(a => (a.id === id ? { ...a, ...patch } : a)) }, log)
  const add = () => onSave({ ...plan, activities: [...acts, { id: uid(), time: '', title: 'New activity', note: '', type: 'see' }] }, `Added an activity to ${label}`)
  const { byAct, loose } = matchReservations(acts, reservations)
  const c = CITIES[day.city]
  const watermark = day.isBirthday ? '四十' : day.city === 'sandiego' ? '' : c?.jp
  const longDate = new Date(Date.UTC(...day.date.split('-').map((n, i) => +n - (i === 1 ? 1 : 0)))).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

  const dropProps = {
    onDragOver: e => { if (e.dataTransfer.types.includes(IDEA_MIME)) { e.preventDefault(); setDropping(true) } },
    onDragLeave: () => setDropping(false),
    onDrop: e => {
      const raw = e.dataTransfer.getData(IDEA_MIME)
      setDropping(false)
      if (raw) { e.preventDefault(); onDropIdea?.(JSON.parse(raw)) }
    },
  }

  const Chip = ({ r }) => {
    const s = STATUSES[r.status]
    return (
      <button onClick={onOpenReservations} className={`chip ${s.cls}`} title={r.title}>
        <Ticket className="h-3 w-3" strokeWidth={2} />{shortTitle(r.title)} · {s.label}{r.status === 'confirmed' && r.confirmation ? ` #${r.confirmation}` : ''}
      </button>
    )
  }

  return (
    <article {...dropProps} className={`glass relative overflow-hidden p-6 sm:p-7 ${day.isBirthday ? 'border-verm dark:shadow-glow-verm' : ''} ${dropping ? 'ring-2 ring-cyan' : ''}`}>
      {watermark && <span aria-hidden className="pointer-events-none absolute right-6 top-14 select-none font-jp text-[72px] font-bold leading-none text-kanji">{watermark}</span>}

      <div className="relative flex items-center justify-between gap-3">
        <div className={`flex min-w-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] ${day.isBirthday ? 'text-verm' : 'text-muted'}`}>
          {day.isBirthday ? <><Cake className="h-3.5 w-3.5 shrink-0" strokeWidth={2} /><span>誕生日 · {birthdayName} turns 40 · Day {day.index + 1}</span></> : <span className="shrink-0">Day {day.index + 1}</span>}
          {!day.isBirthday && <span className="min-w-0 truncate normal-case tracking-normal text-ink/80">· <Editable value={plan.theme} placeholder="name this day" label="day title" onSave={v => onSave({ ...plan, theme: v }, `Renamed ${label} to "${v}"`)} /></span>}
        </div>
        <div className="flex shrink-0 items-center">
          {onPrev && <IconBtn icon={ChevronLeft} label="Previous day" onClick={onPrev} />}
          {onNext && <IconBtn icon={ChevronRight} label="Next day" onClick={onNext} />}
        </div>
      </div>

      <header className="relative mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line pb-5">
        <span className="neon-soft font-display font-wide text-[72px] font-extralight leading-[0.9] tabular">{+day.date.slice(8)}</span>
        <div className="min-w-0">
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{longDate.replace(',', ' ·')}</div>
          <div className="mt-2">
            {['depart', 'return', 'travel'].includes(day.kind)
              ? <span className="chip border-cyan/60 text-cyan">{day.kind === 'travel' ? <TrainFront className="h-3 w-3" strokeWidth={2} /> : <Plane className="h-3 w-3" strokeWidth={2} />}{CITIES[day.from]?.name} → {CITIES[day.to]?.name}</span>
              : <CityBadge city={day.city} />}
          </div>
        </div>
        {day.isBirthday && <span className="neon flicker font-display font-wide text-[34px] font-normal text-verm">40</span>}
      </header>

      {leg && (
        <div className="relative mt-4 rounded-xl border border-cyan/30 bg-cyan/5 px-4 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3 font-mono text-[12px]">
            <span className="text-cyan">{leg.mode}</span><span className="text-muted">{leg.duration}</span><span className="text-amber">{leg.cost}</span>
          </div>
          <p className="mt-1 text-[13px] text-muted">{leg.detail}</p>
        </div>
      )}

      {acts.length === 0 ? (
        <div className="relative mt-5 flex flex-col items-center gap-3 rounded-card border border-dashed border-line-2 py-10 text-muted">
          Nothing planned yet
          <button className="btn-outline border-dashed" onClick={add}><Plus className="h-4 w-4" strokeWidth={1.6} />Add activity</button>
        </div>
      ) : (
        <ul className="relative divide-y divide-line">
          {acts.map((a, i) => {
            const T = TYPES[a.type] || TYPES.see
            return (
              <li key={a.id} {...rowProps(i)} className="group flex items-start gap-3 py-4 data-[over=true]:border-t-2 data-[over=true]:border-cyan">
                <button {...gripProps(i, a.title)} className="mt-1 cursor-grab touch-none rounded text-muted opacity-60 hover:opacity-100 active:cursor-grabbing">
                  <GripVertical className="h-4 w-4" strokeWidth={1.6} />
                </button>
                <div className="w-14 shrink-0 pt-0.5 font-mono text-[13px] sm:w-16">
                  <Editable value={a.time} display={to24(a.time)} placeholder="time" label="time" onSave={v => upd(a.id, { time: v })} />
                </div>
                <label title={T.label} className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-bg-2 text-cyan">
                  <T.icon className="h-4 w-4" strokeWidth={1.6} />
                  <select value={a.type} onChange={e => upd(a.id, { type: e.target.value })} aria-label="Activity type" className="absolute inset-0 cursor-pointer opacity-0">
                    {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
                  </select>
                </label>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium"><Editable value={a.title} label="activity" onSave={v => upd(a.id, { title: v }, `Edited "${v}" on ${label}`)} /></div>
                  <div className="mt-0.5 text-[13px] text-muted"><Editable value={a.note} multiline clamp placeholder="Add a note…" label="note" onSave={v => upd(a.id, { note: v })} /></div>
                  {byAct[a.id] && <div className="mt-2 flex flex-wrap gap-2">{byAct[a.id].map(r => <Chip key={r.id} r={r} />)}</div>}
                </div>
                <IconBtn icon={Minus} label={`Remove ${a.title}`} className="sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  onClick={() => onSave({ ...plan, activities: acts.filter(x => x.id !== a.id) }, `Removed "${a.title}" from ${label}`)} />
              </li>
            )
          })}
        </ul>
      )}

      {loose.length > 0 && <div className="relative mt-3 flex flex-wrap gap-2">{loose.map(r => <Chip key={r.id} r={r} />)}</div>}
      {acts.length > 0 && (
        <button className="btn-outline relative mt-5 border-dashed" onClick={add}><Plus className="h-4 w-4" strokeWidth={1.6} />Add activity</button>
      )}
    </article>
  )
}
