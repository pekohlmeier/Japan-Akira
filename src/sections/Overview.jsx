import { useState } from 'react'
import { Cake, Plane, Star, AlertTriangle, Route as RouteIcon, ExternalLink } from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES, diffDays, fmtDate, fmtShort, todayJST, todayLocal } from '../lib/schedule'
import { Avatar, Countdown, Empty, Panel, PhotoSlot, StatTile, StatusPill, STATUSES, isUrgent, timeAgo, useMoney, useNow } from '../components/ui'
import { TYPES } from '../components/DayCard'
import { NeonSign, Skyline } from '../components/Atmosphere'
import { splitTitle, TITLE_KANJI } from '../components/shell'
import { useNav } from '../App'

const MARATHON = '2027-03-07'

const leadFlight = state => state.flights.find(x => x.status === 'confirmed') || state.flights.find(x => x.fav) || state.flights[0]
const depTime = f => f?.outbound?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)

// Departure = the lead flight's local time (San Diego is UTC−8 in February), falling back to midnight.
export function departureTarget(state) {
  const f = leadFlight(state)
  const [y, m, d] = state.trip.departDate.split('-').map(Number)
  const t = depTime(f)
  let h = 0, min = 0
  if (t) { h = (+t[1] % 12) + (t[3].toUpperCase() === 'PM' ? 12 : 0); min = +t[2] }
  return Date.UTC(y, m - 1, d, h + 8, min)
}
export const birthdayTarget = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) - 9 * 3600_000 }
const sdTime = ms => new Date(ms).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const pad = n => String(n).padStart(2, '0')

function useOverviewData() {
  const { state, schedule, budget } = useStore()
  const today = todayLocal()
  const res = state.reservations.filter(r => r.status !== 'cancelled')
  const count = k => res.filter(r => r.status === k).length
  // Average trip cost per traveler, leaving out personal shopping (flights are now per-person lines).
  const shared = (budget.total - (budget.byCat.Shopping || 0)) / 2
  const deadlines = state.reservations.filter(r => !['confirmed', 'cancelled'].includes(r.status)).flatMap(r => [
    r.opens && r.opens > today && { date: r.opens, title: `${r.title} · booking opens`, r, sub: r.owner && r.owner !== 'both' ? `${state.travelers.find(t => t.id === r.owner)?.name} owns` : 'Both' },
    r.deadline && { date: r.deadline, title: r.title, r, urgent: isUrgent(r.deadline, r.status) },
  ]).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date))
  return { state, schedule, budget, today, res, count, shared, deadlines, paidAny: budget.committed > 0 }
}

export default function Overview() {
  const { schedule } = useStore()
  const liveDay = schedule.days.find(d => d.date === todayJST() && d.index > 0)
  return (
    <div className="space-y-5">
      <div className="hidden space-y-5 sm:block">
        {liveDay ? <TodayCard day={liveDay} /> : <Hero />}
        <RoutePanel />
        <DesktopStats />
      </div>
      <div className="space-y-4 sm:hidden">
        {liveDay ? <TodayCard day={liveDay} /> : <MobileHero />}
        <MobileRoute />
        <MobileStats />
        <UrgentCard />
      </div>
      {schedule.mismatch !== 0 && <MismatchBanner />}
      <Panels />
    </div>
  )
}

function Hero() {
  const { state, schedule } = useStore()
  const { trip } = state
  const bday = birthdayTarget(trip.birthday)
  const f = leadFlight(state)
  const booked = f?.status === 'confirmed'
  const t = depTime(f)
  const name = splitTitle(trip.title)
  return (
    <section className="relative isolate overflow-hidden rounded-hero border border-line bg-hero px-9 pb-9 pt-7">
      <span aria-hidden className="beam beam-a" />
      <span aria-hidden className="beam beam-b" />
      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] w-full" />
      <span aria-hidden className="pointer-events-none absolute -right-4 -top-8 select-none font-jp text-[260px] font-bold leading-none text-kanji">東京</span>
      <NeonSign className="absolute right-10 top-24 hidden text-[26px] lg:block">四十歳</NeonSign>
      <div className="relative flex justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
        <span>N 35.68° · E 139.76° · Rain 80%</span>
        {f && <span className="hidden text-right lg:inline">{f.airline} · {f.route} · <span className={booked ? 'text-verm neon-soft' : ''}>{booked ? 'Booked' : 'Not booked'}</span></span>}
      </div>
      <div className="relative mt-12 font-mono text-[11px] uppercase tracking-[0.18em] text-cyan neon-soft">
        {fmtDate(trip.departDate, { month: 'short', day: '2-digit' })} — {fmtDate(trip.returnDate, { month: 'short', day: '2-digit' })} · {trip.returnDate.slice(0, 4)} · {schedule.totalNights} nights in Japan
      </div>
      <h2 className="relative mt-3 font-display font-wide text-[36px] font-extralight uppercase leading-[0.95] tracking-[0.04em] md:text-[40px] lg:text-[48px] xl:text-[72px]">
        {name.words.filter((_, i) => i !== name.hot).join(' ')}<br />
        <span className="neon flicker font-medium text-cyan">{name.words[name.hot]}</span>
        <span className="ml-4 align-middle font-jp text-[18px] font-bold normal-case tracking-[0.2em] text-verm neon-soft xl:text-[26px]">{TITLE_KANJI}</span>
      </h2>
      {name.sub && <div className="relative mt-3 font-display font-wide text-[15px] font-light uppercase tracking-[0.32em] text-verm neon-soft xl:text-[19px]">{name.sub}</div>}
      <p className="relative mt-4 text-lead text-ink/85">{trip.tagline}</p>
      <div className="relative mt-8 grid max-w-[760px] gap-4 md:grid-cols-2">
        <Countdown target={bday} label="To the birthday · midnight Tokyo" tone="verm" icon={Cake} done="Happy 40th 🎂"
          sub={`${fmtDate(trip.birthday)}, 00:00 JST · ${sdTime(bday)} in San Diego`} />
        <Countdown target={departureTarget(state)} label={`To departure · ${f?.route || 'SAN → TYO'}`} tone="cyan" icon={Plane} done="You're on your way"
          sub={booked && t
            ? `${fmtDate(trip.departDate)} · ${f.flights.split(/[\s+·/]+/)[0]} at ${t[0]} PT · booked`
            : `${fmtDate(trip.departDate)} · counts to the lead flight's departure time`} />
      </div>
    </section>
  )
}

function MobileHero() {
  const { state } = useStore()
  const { trip } = state
  const now = useNow()
  const b = birthdayTarget(trip.birthday) - now
  const d = departureTarget(state) - now
  const parts = ms => ms > 0 ? { d: Math.floor(ms / 864e5), h: Math.floor(ms % 864e5 / 36e5), m: Math.floor(ms % 36e5 / 6e4), s: Math.floor(ms % 6e4 / 1e3) } : null
  const bp = parts(b), dp = parts(d)
  return (
    <section className="relative isolate overflow-hidden rounded-hero border border-line bg-hero p-5 pb-16">
      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] w-full" />
      <span aria-hidden className="pointer-events-none absolute -right-3 -top-5 select-none font-jp text-[120px] font-bold leading-none text-kanji">東京</span>
      <div className="relative font-mono text-[11px] uppercase tracking-[0.16em] text-cyan">
        {fmtDate(trip.departDate, { month: 'short', day: '2-digit' })} — {fmtDate(trip.returnDate, { month: 'short', day: '2-digit' })} · {trip.returnDate.slice(0, 4)}
      </div>
      <div className="relative mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-verm">To the birthday · midnight Tokyo</div>
      {bp ? <>
        <div className="relative mt-1 flex items-baseline gap-3"><span className="neon-soft font-display font-wide text-[72px] font-extralight leading-none tabular">{bp.d}</span><span className="text-muted">days</span></div>
        <div className="neon relative mt-2 font-mono text-[22px] text-verm tabular">{pad(bp.h)}:{pad(bp.m)}:{pad(bp.s)}</div>
      </> : <div className="relative mt-2 font-display text-display-sm">Happy 40th 🎂</div>}
      {dp && <div className="relative mt-4 text-[13px] text-ink/80">Departure in {dp.d} days · {pad(dp.h)}:{pad(dp.m)}:{pad(dp.s)}</div>}
    </section>
  )
}
function RoutePanel() {
  const { schedule, state } = useStore()
  const stops = [
    { key: 'out', city: 'sandiego', name: 'SAN', a: fmtShort(state.trip.departDate), b: 'Depart' },
    ...schedule.stays.map(s => ({ key: s.id, city: s.city, name: CITIES[s.city].name, a: `${fmtShort(s.checkIn)}–${s.checkOut.slice(5, 7) === s.checkIn.slice(5, 7) ? +s.checkOut.slice(8) : fmtShort(s.checkOut)}`, b: `${s.nights} night${s.nights > 1 ? 's' : ''}` })),
    { key: 'home', city: 'sandiego', name: 'SAN', a: fmtShort(state.trip.returnDate), b: 'Home' },
  ]
  return (
    <Panel title="Route" right={<span className="hidden font-mono text-[11px] tracking-[0.16em] text-muted md:inline">{stops.map(s => (s.city === 'sandiego' ? 'SAN' : CITIES[s.city].jp)).join(' · ')}</span>}>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
        {stops.map((s, i) => {
          const next = stops[i + 1]
          const flight = !next || s.city === 'sandiego' || next.city === 'sandiego'
          const c = CITIES[s.city]
          return (
            <div key={s.key} className="min-w-0">
              <div className="flex items-center">
                <span className={`shrink-0 rounded-full border-[3px] bg-surface ${s.city === 'sandiego' ? 'h-3 w-3 border-muted' : 'h-4 w-4 route-glow'}`} style={s.city === 'sandiego' ? {} : { borderColor: c.color, color: c.color }} />
                {next && (flight
                  ? <span className="mx-2 h-px flex-1 border-t border-dashed border-line-2" />
                  : <span className="mx-2 h-[3px] flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${c.color}, ${CITIES[next.city].color})` }} />)}
              </div>
              <div className="mt-3 pr-2">
                {s.city === 'sandiego' ? <Plane className="h-3.5 w-3.5 text-muted" strokeWidth={1.6} /> : <div className="font-jp text-[19px] font-bold leading-none" style={{ color: c.color }}>{c.jp}</div>}
                <div className="mt-1.5 text-[14px]">{s.name}</div>
                <div className="mt-2 font-mono text-[11px] text-muted">{s.a}<br />{s.b}</div>
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function MobileRoute() {
  const { schedule } = useStore()
  return (
    <section className="glass flex items-start px-4 py-4">
      {schedule.stays.map((s, i) => {
        const c = CITIES[s.city]
        const next = schedule.stays[i + 1]
        return (
          <div key={s.id} className={`${next ? 'flex-1' : ''} min-w-0`}>
            <div className="flex items-center">
              <span className="h-3.5 w-3.5 shrink-0 rounded-full border-[3px] bg-surface route-glow" style={{ borderColor: c.color, color: c.color }} />
              {next && <span className="mx-2 h-[2px] flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${c.color}, ${CITIES[next.city].color})` }} />}
            </div>
            <div className="mt-2 font-jp text-[17px] font-bold" style={{ color: c.color }}>{c.jp}</div>
            <div className="font-mono text-[10px] uppercase text-muted">{s.nights}n</div>
          </div>
        )
      })}
    </section>
  )
}

function ResBar({ count, total }) {
  const segs = [['idea', 'bg-line-2'], ['shortlist', 'bg-ink/60'], ['to-book', 'bg-amber'], ['requested', 'bg-amber/50'], ['confirmed', 'bg-verm']]
  return (
    <div className="flex h-1.5 gap-1">
      {segs.map(([k, cls]) => count(k) > 0 && <span key={k} className={`rounded-full ${cls}`} style={{ flexGrow: count(k) }} title={`${STATUSES[k].label}: ${count(k)}`} />)}
      {total === 0 && <span className="flex-1 rounded-full bg-line" />}
    </div>
  )
}

function DesktopStats() {
  const { state, schedule, res, count, shared, paidAny } = useOverviewData()
  const money = useMoney()
  const travelDays = schedule.days.length - schedule.totalNights
  return (
    <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatTile label="Trip length" value={`${schedule.days.length} days`} sub={`${schedule.totalNights} nights in Japan · ${travelDays} travel days`} />
      <StatTile label="Destinations" value={`${schedule.destinations.length} cities`} sub={`${schedule.stays.length} stays · Fuji ryokan ${state.trip.fujiRyokan ? 'included' : 'optional'}`} />
      <StatTile label="Est. per traveler" value={money(shared)} sub={`Before shopping · estimate, ${paidAny ? 'some paid' : 'nothing paid'}`} />
      <StatTile label="Reservations" value={`${count('confirmed')} / ${res.length}`} sub={`confirmed · ${count('to-book')} to book now`}>
        <ResBar count={count} total={res.length} />
      </StatTile>
    </section>
  )
}

function MobileStats() {
  const { state, schedule, res, count, shared } = useOverviewData()
  const money = useMoney()
  const open = state.decisions.filter(d => !d.decided)
  return (
    <section className="grid grid-cols-2 gap-3 [&>*]:p-4">
      <StatTile size="text-[26px]" label="Trip" value={`${schedule.days.length} days`} sub={`${schedule.totalNights} nights`} />
      <StatTile size="text-[26px]" label="Per traveler" value={money(shared)} sub="estimate" />
      <StatTile size="text-[26px]" label="Confirmed" value={`${count('confirmed')} / ${res.length}`} sub={`${count('to-book')} to book now`} />
      <StatTile size="text-[26px]" label="Decisions" value={`${open.length} open`} sub={open.slice(0, 2).map(d => d.short || d.question.split(/[?:]/)[0].split(' ').slice(-2).join(' ')).join(', ')} />
    </section>
  )
}

function UrgentCard() {
  const { deadlines, state, today } = useOverviewData()
  const go = useNav()
  const u = deadlines.find(d => d.urgent)
  if (!u) return null
  const days = diffDays(today, u.date)
  return (
    <button onClick={() => go('reservations')} className="glass block w-full border-verm/70 bg-verm/10 p-5 text-left">
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-verm">
        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} />{days < 0 ? `Overdue ${-days} days` : `Due in ${days} days`} · {fmtShort(u.date)}
      </div>
      <div className="mt-2 text-[17px] font-medium">{u.title}</div>
      <div className="mt-2 flex items-center gap-2 text-[13px] text-muted">
        <StatusPill status={u.r.status} />{u.r.owner !== 'both' ? `${state.travelers.find(t => t.id === u.r.owner)?.name} owns` : 'Both own'}
      </div>
    </button>
  )
}

function MismatchBanner() {
  const { schedule } = useStore()
  const go = useNav()
  return (
    <button onClick={() => go('itinerary')} className="w-full rounded-card border border-amber/60 bg-amber/10 p-4 text-left text-amber">
      ⚠ Your stays add up to {schedule.plannedNights} nights but the trip is {schedule.totalNights}. Fix it in the Itinerary →
    </button>
  )
}

function Panels() {
  const { state, schedule, deadlines, today } = useOverviewData()
  const go = useNav()
  const money = useMoney()
  const [allLinks, setAllLinks] = useState(false)
  const flights = state.flights.filter(f => f.fav || ['shortlist', 'confirmed'].includes(f.status))
  const favStays = state.accommodations.filter(h => h.fav && schedule.stays.some(s => s.id === h.stayId)).slice(0, 4)
  const adv = state.adventures.filter(a => a.top).map(a => ({ ...a, date: a.day != null ? schedule.days[a.day]?.date : null }))
    .sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))
  const links = allLinks ? state.links : state.links.slice(0, 3)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
      <Panel title="Upcoming deadlines" action={() => go('reservations')} actionLabel="All reservations">
        {deadlines.length === 0 ? <Empty>Nothing due. Nice.</Empty> : (
          <ul className="divide-y divide-line border-t border-line">
            {deadlines.slice(0, 5).map((d, i) => {
              const days = diffDays(today, d.date)
              return (
                <li key={i} className="flex items-center gap-3 py-3.5">
                  <span className={`w-12 shrink-0 font-mono text-[12px] ${d.urgent ? 'text-verm' : 'text-muted'}`}>{fmtShort(d.date)}</span>
                  <button onClick={() => go('reservations')} className="min-w-0 flex-1 text-left">
                    <div className="text-[14px] leading-snug">{d.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[12px] text-muted">
                      {d.urgent && <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-verm"><AlertTriangle className="h-3 w-3" strokeWidth={2} />Urgent</span>}
                      {d.sub || (days < 0 ? 'overdue' : `${days} days left`)}
                    </div>
                  </button>
                  <StatusPill status={d.r.status} />
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Panel title="Decisions" action={() => go('companions')} actionLabel="Companions">
        <ul className="divide-y divide-line border-t border-line">
          {state.decisions.filter(d => !d.decided).slice(0, 4).map(d => {
            const votes = state.travelers.map(t => d.votes?.[t.id])
            const agreed = votes.every(Boolean) && new Set(votes).size === 1
            return (
              <li key={d.id} className="py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[14px] leading-snug">{d.question}</span>
                  <span className={`shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] ${agreed ? 'text-cyan' : 'text-amber'}`}>{agreed ? 'Agreed' : 'Open'}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  {state.travelers.map(t => {
                    const o = d.options.find(x => x.id === d.votes?.[t.id])
                    const label = !o ? 'Not voted' : o.id === 'yes' ? 'Yes' : o.id === 'no' ? 'No' : o.label
                    return <span key={t.id} className={`flex items-center gap-1.5 text-[12px] ${!o ? 'text-muted' : o.id === 'no' ? 'text-verm' : 'text-ink'}`}><Avatar who={t.id} size={20} />{label}</span>
                  })}
                  <button onClick={() => go('companions')} className="ml-auto text-[12px] text-cyan underline underline-offset-4">Decide</button>
                </div>
              </li>
            )
          })}
          {state.decisions.every(d => d.decided) && <li className="py-3 text-muted">All decided.</li>}
        </ul>
      </Panel>

      <Panel title="Flight shortlist" action={() => go('flights')} actionLabel="Flights">
        <ul className="divide-y divide-line border-t border-line">
          {flights.map(f => (
            <li key={f.id} className="py-3.5">
              <div className="flex items-start gap-2">
                <Star className={`mt-0.5 h-4 w-4 shrink-0 ${f.fav ? 'text-amber' : 'text-muted'}`} strokeWidth={1.6} fill={f.fav ? 'currentColor' : 'none'} />
                <span className="min-w-0 flex-1 text-[14px] font-medium">{f.airline} · {f.route}</span>
                <StatusPill status={f.status} confNo={f.confirmation} />
              </div>
              <div className="mt-1.5 pl-6 font-mono text-[11px] text-muted">{[f.flights || '[FLT#]', f.outbound?.split('→')[0].trim(), f.cabin].filter(Boolean).join(' · ')}</div>
              <div className="mt-1.5 pl-6 font-mono text-[12px]">{!f.pricePP ? 'Points + fees' : f.priceNote ? `${money(f.pricePP, true)} · ${f.priceNote}` : `${money(f.pricePP)} pp · ${money(f.pricePP * 2)} for two`}</div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Favorite stays" action={() => go('stays')} actionLabel="Stays">
        {favStays.length === 0 ? <Empty>Heart a stay to pin it here.</Empty> : (
          <div className="grid grid-cols-2 gap-3">
            {favStays.map(h => {
              const stay = schedule.stays.find(s => s.id === h.stayId)
              return (
                <button key={h.id} onClick={() => go('stays')} className="min-w-0 text-left">
                  <PhotoSlot className="aspect-[4/3] rounded-xl border border-line" caption={`Photo · ${h.type || h.area}`} />
                  <div className="mt-2 truncate text-[13px]">{CITIES[stay.city].name} · {h.name}</div>
                  <div className="mt-1.5"><StatusPill status={h.status} confNo={h.confirmation} /></div>
                </button>
              )
            })}
          </div>
        )}
      </Panel>

      <Panel title="Top adventures" action={() => go('adventure')} actionLabel="Nature">
        <ul className="divide-y divide-line border-t border-line">
          {adv.map(a => (
            <li key={a.id} className="flex gap-4 py-3.5">
              <span className={`w-12 shrink-0 font-mono text-[12px] ${a.date === MARATHON || a.date === state.trip.birthday ? 'text-verm' : 'text-muted'}`}>{a.date ? fmtShort(a.date) : '—'}</span>
              <div className="min-w-0">
                <div className="text-[14px]">{a.title}</div>
                <div className="truncate text-[12px] text-muted">{a.stats}</div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Recent changes">
        <ul className="divide-y divide-line border-t border-line">
          {state.changelog.slice(0, 4).map(c => (
            <li key={c.id} className="flex items-start gap-3 py-3">
              <Avatar who={c.who} size={26} />
              <div className="min-w-0">
                <div className="text-[14px] leading-snug">{c.text}</div>
                <div className="text-[12px] text-muted">{timeAgo(c.at)}</div>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`https://www.google.com/maps/dir/San+Diego+International+Airport/Tokyo+Station/Kyoto+Station/Osaka+Station/Tokyo+Station`} target="_blank" rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-chip border border-line-2 px-3 text-[12px] text-cyan hover:border-cyan"><RouteIcon className="h-3.5 w-3.5" strokeWidth={1.6} />Route in Google Maps</a>
          {links.map(l => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-chip border border-line-2 px-3 text-[12px] text-cyan hover:border-cyan">
              <ExternalLink className="h-3 w-3" strokeWidth={2} />{l.label}
            </a>
          ))}
          {state.links.length > 3 && <button onClick={() => setAllLinks(v => !v)} className="h-8 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink">{allLinks ? 'Fewer' : `+${state.links.length - 3} more`}</button>}
        </div>
      </Panel>
    </div>
  )
}

function TodayCard({ day }) {
  const { state } = useStore()
  const go = useNav()
  const plan = state.days[day.index]
  return (
    <section className="glass border-cyan/60 p-6 dark:shadow-glow-cyan sm:p-8">
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan" /> Today in Japan · Day {day.index + 1} · {fmtDate(day.date)}</div>
      <h2 className="mt-3 font-display font-wide text-display-md font-[250]">{plan?.theme || CITIES[day.city].name}</h2>
      <ul className="mt-5 divide-y divide-line">
        {(plan?.activities || []).map(a => {
          const T = TYPES[a.type] || TYPES.see
          return (
            <li key={a.id} className="flex items-center gap-4 py-2.5">
              <span className="w-16 shrink-0 font-mono text-[12px] text-muted">{a.time}</span>
              <T.icon className="h-4 w-4 shrink-0 text-cyan" strokeWidth={1.6} />
              <span>{a.title}</span>
            </li>
          )
        })}
      </ul>
      <button onClick={() => go('itinerary')} className="btn-outline mt-5">Open the full day</button>
    </section>
  )
}
