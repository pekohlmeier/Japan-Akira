import { useEffect, useState } from 'react'
import { Check, AlertTriangle, GripVertical, Minus, Plus, X } from 'lucide-react'
import { useStore, uid } from '../lib/store'
import { CITIES, addDays, fmtDate, fmtShort, legInfo, todayJST } from '../lib/schedule'
import { WEATHER } from '../data/seed'
import { CityBadge, Editable, IconBtn, Panel, Empty } from '../components/ui'
import DayCard, { useReorder, IDEA_MIME } from '../components/DayCard'
import { useNav } from '../App'

const MARATHON = '2027-03-07'
const KIND = { food: ['eat', 'Food'], music: ['music', 'Music'], architecture: ['culture', 'Design'], science: ['science', 'Science'], history: ['culture', 'History'], culture: ['culture', 'Culture'] }

export default function Itinerary() {
  const { state, set, schedule, updateItem } = useStore()
  const go = useNav()
  const live = schedule.days.find(d => d.date === todayJST())?.index
  const [sel, setSel] = useState(() => {
    const saved = sessionStorage.getItem('japan40:day')
    return live ?? (saved !== null && Number.isFinite(+saved) ? +saved : Math.max(0, schedule.days.findIndex(d => d.isBirthday)))
  })
  const idx = Math.max(0, Math.min(sel, schedule.days.length - 1))
  useEffect(() => { sessionStorage.setItem('japan40:day', String(idx)) }, [idx])

  const day = schedule.days[idx]
  const plan = state.days[day.index] || { theme: '', activities: [] }
  const save = (next, log) => set(['days', String(day.index)], next, log)
  const leg = day.from && day.to && ['depart', 'return', 'travel'].includes(day.kind) ? legInfo(day.from, day.to) : null
  const linked = state.reservations.filter(r => r.day === day.index && r.status !== 'cancelled')
  const here = day.city === 'sandiego' ? 'tokyo' : day.city

  // Ideas: this city's first, then elsewhere. Anything already on the day is left out.
  const all = [
    ...state.adventures
      .filter(a => a.day == null && !(a.date && (a.date < state.trip.departDate || a.date > state.trip.returnDate))) // skip fixed-date events outside the trip
      .map(a => ({ id: a.id, src: 'adventure', title: a.title, sub: `${a.level === 'Spectator' || a.date ? 'Event' : 'Hike'} · ${CITIES[a.city]?.name}`, why: a.why, type: 'adventure', city: a.city })),
    ...state.experiences.filter(e => e.fav).map(e => ({ id: e.id, src: 'experience', title: e.title, sub: `${KIND[e.kind]?.[1] || 'Idea'} · ${CITIES[e.city]?.name}`, why: e.why, type: KIND[e.kind]?.[0] || 'see', city: e.city })),
  ].filter(i => !plan.activities.some(a => a.title === i.title))
  const ideas = [...all.filter(i => i.city === here), ...all.filter(i => i.city !== here)].slice(0, 6)

  const addIdea = i => {
    save({ ...plan, activities: [...plan.activities, { id: uid(), time: '', title: i.title, note: i.why || '', type: i.type }] }, `Added "${i.title}" to Day ${day.index + 1}`)
    if (i.src === 'adventure') updateItem('adventures', i.id, { day: day.index })
  }

  return (
    <div className="space-y-6">
      <TripShape />

      <nav aria-label="Days" className="-mx-5 overflow-x-auto px-5 py-1 scrollbar-hide sm:mx-0 sm:px-0">
        <div className="flex gap-2">
          {schedule.days.map(d => {
            const on = d.index === idx
            const tag = d.isBirthday ? '40' : d.date === MARATHON ? 'RUN' : null
            return (
              <button key={d.index} onClick={() => setSel(d.index)} aria-pressed={on} aria-label={fmtDate(d.date)}
                className={`flex h-[84px] w-16 shrink-0 flex-col items-center justify-center rounded-xl border bg-surface/60 transition-colors duration-base ${on ? 'border-ink' : 'border-line hover:border-line-2'} ${d.isBirthday && !on ? 'border-verm/60' : ''}`}>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{fmtDate(d.date, { weekday: 'short' })}</span>
                <span className="font-display font-wide text-[24px] font-light leading-tight tabular">{+d.date.slice(8)}</span>
                <span className="mt-1 h-[3px] w-6 rounded-full" style={{ background: CITIES[d.city]?.color }} />
                <span className={`mt-1 h-3 font-mono text-[9px] ${d.isBirthday ? 'text-verm' : 'text-amber'}`}>{tag}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <DayCard key={day.index} day={day} plan={plan} onSave={save} leg={leg} reservations={linked}
          birthdayName={state.travelers[0]?.name}
          onPrev={idx > 0 ? () => setSel(idx - 1) : null}
          onNext={idx < schedule.days.length - 1 ? () => setSel(idx + 1) : null}
          onOpenReservations={() => go('reservations')}
          onDropIdea={addIdea} />

        <div className="space-y-4">
          <Panel title="Ideas tray" right={<span className="label hidden whitespace-nowrap pt-1 sm:inline">Drag onto a day</span>}>
            {ideas.length === 0 ? (
              <Empty action={<button className="btn-outline" onClick={() => go('food')}>Browse food & culture</button>}>No saved ideas yet. Heart things in Food & Culture.</Empty>
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {ideas.map(i => (
                  <li key={i.src + i.id} draggable
                    onDragStart={e => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData(IDEA_MIME, JSON.stringify(i)) }}
                    className="group flex cursor-grab items-start gap-2 py-3 active:cursor-grabbing">
                    <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-muted" strokeWidth={1.6} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] leading-snug">{i.title}</div>
                      <div className="text-[12px] text-muted">{i.sub}</div>
                    </div>
                    <IconBtn icon={Plus} label={`Add ${i.title} to this day`} onClick={() => addIdea(i)} className="-my-1 text-cyan sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" />
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Late February">
            <ul className="divide-y divide-line border-t border-line">
              {schedule.destinations.filter(c => WEATHER[c]).map(c => (
                <li key={c} className="flex items-start gap-3 py-3.5">
                  <span className="shrink-0 pt-0.5"><CityBadge city={c} /></span>
                  <div className="min-w-0">
                    <div className="text-[14px]">{WEATHER[c].head}</div>
                    <div className="text-[12px] text-muted">{WEATHER[c].detail}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function TripShape() {
  const { state, set, schedule } = useStore()
  const { trip } = state
  const setStays = (stays, log) => set('trip.stays', stays, log)
  const { rowProps, gripProps } = useReorder(trip.stays, next => setStays(next, 'Reordered stays'))
  const bump = (i, delta) => {
    const s = [...trip.stays]
    const n = Math.max(1, s[i].nights + delta)
    s[i] = { ...s[i], nights: n }
    setStays(s, `Set ${CITIES[s[i].city].name} to ${n} night${n > 1 ? 's' : ''}`)
  }
  // Too many nights: trim from the last stay backwards (every stay keeps at least 1 night).
  // Too few: add the difference to the last stay.
  const fit = () => {
    const s = trip.stays.map(x => ({ ...x }))
    let extra = schedule.mismatch
    if (extra < 0) s[s.length - 1].nights -= extra
    for (let i = s.length - 1; i >= 0 && extra > 0; i--) {
      const take = Math.min(extra, s[i].nights - 1)
      s[i].nights -= take
      extra -= take
    }
    setStays(s, 'Fit stays to the trip dates')
  }
  const ok = schedule.mismatch === 0
  const dateFmt = iso => fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '')

  return (
    <Panel pad="p-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h2 className="panel-title">Trip shape</h2>
        <span className="font-mono text-[13px]">
          <Editable type="date" value={trip.departDate} display={dateFmt(trip.departDate)} label="departure date"
            onSave={v => v && set('trip.departDate', v, `Moved departure to ${fmtDate(v)}`)} />
          {' → '}
          <Editable type="date" value={trip.returnDate} display={`${dateFmt(trip.returnDate)}, ${trip.returnDate.slice(0, 4)}`} label="return date"
            onSave={v => v && v > addDays(trip.departDate, 1) && set('trip.returnDate', v, `Moved return to ${fmtDate(v)}`)} />
        </span>
        <span className={`inline-flex items-center gap-1.5 font-mono text-[12px] ${ok ? 'text-cyan' : 'text-amber'}`}>
          {ok ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} />}
          {schedule.plannedNights} of {schedule.totalNights} nights planned
          {!ok && <button onClick={fit} className="ml-1 underline underline-offset-4">fit last stay</button>}
        </span>
        <button role="switch" aria-checked={trip.fujiRyokan} onClick={() => set('trip.fujiRyokan', !trip.fujiRyokan, trip.fujiRyokan ? 'Removed the Fuji-view ryokan night' : 'Added the Fuji-view ryokan night')}
          className="ml-auto flex min-h-[44px] items-center gap-3 text-[14px]">
          Fuji-view ryokan at Kawaguchiko
          <span className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-base ${trip.fujiRyokan ? 'border-city-fuji bg-city-fuji' : 'border-line-2 bg-bg-2'}`}>
            <span className={`absolute top-[2px] h-[18px] w-[18px] rounded-full transition-all duration-base ${trip.fujiRyokan ? 'left-[21px] bg-on-accent' : 'left-[2px] bg-ink'}`} />
          </span>
        </button>
      </div>

      <div className="mt-5 flex h-[5px] gap-1" aria-hidden>
        {schedule.stays.map(s => <span key={s.id} className="rounded-full route-glow" style={{ flexGrow: s.nights, background: CITIES[s.city].color, color: CITIES[s.city].color }} />)}
      </div>

      <ul className="mt-4 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {trip.stays.map((s, i) => {
          const d = schedule.stays.find(x => x.id === s.id)
          const c = CITIES[s.city]
          return (
            <li key={s.id} {...rowProps(i)} className="group relative rounded-card border border-line bg-bg-2/40 p-4 data-[over=true]:border-cyan">
              <div className="flex items-center gap-2">
                <button {...gripProps(i, c.name)} className="cursor-grab touch-none text-muted active:cursor-grabbing"><GripVertical className="h-4 w-4" strokeWidth={1.6} /></button>
                <span className="font-jp text-[19px] font-bold" style={{ color: c.color }}>{c.jp}</span>
                <label className="relative text-[15px]">
                  {c.name}
                  <select value={s.city} aria-label="City" className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={e => { const st = [...trip.stays]; st[i] = { ...s, city: e.target.value }; setStays(st, `Changed a stay to ${CITIES[e.target.value].name}`) }}>
                    {Object.entries(CITIES).filter(([k]) => k !== 'sandiego').map(([k, cc]) => <option key={k} value={k}>{cc.name}</option>)}
                  </select>
                </label>
                {trip.stays.length > 1 && (
                  <IconBtn icon={X} label={`Remove ${c.name} stay`} className="ml-auto h-7 w-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                    onClick={() => setStays(trip.stays.filter(x => x.id !== s.id), `Removed a ${c.name} stay`)} />
                )}
              </div>
              <div className="mt-2 font-mono text-[12px] text-muted">{d && `${fmtShort(d.checkIn)} → ${fmtShort(d.checkOut)}`}</div>
              <div className="mt-3 flex items-center gap-3">
                <button onClick={() => bump(i, -1)} aria-label="One fewer night" className="flex h-9 w-9 items-center justify-center rounded-full border border-line-2 hover:bg-raised"><Minus className="h-4 w-4" strokeWidth={1.6} /></button>
                <span className="font-mono text-[14px] tabular">{d?.nights ?? s.nights} night{(d?.nights ?? s.nights) > 1 ? 's' : ''}</span>
                <button onClick={() => bump(i, 1)} aria-label="One more night" className="flex h-9 w-9 items-center justify-center rounded-full border border-line-2 hover:bg-raised"><Plus className="h-4 w-4" strokeWidth={1.6} /></button>
              </div>
              {s.id === 'tokyo1' && trip.fujiRyokan && <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-city-fuji">+1 night 河口湖 after</div>}
            </li>
          )
        })}
      </ul>
      <button onClick={() => setStays([...trip.stays, { id: uid(), city: 'tokyo', nights: 1 }], 'Added a stay')}
        className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink">
        <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />Add stay
      </button>
    </Panel>
  )
}
