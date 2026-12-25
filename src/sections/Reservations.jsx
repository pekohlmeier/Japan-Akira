import { Fragment, useState } from 'react'
import { ExternalLink, MoreHorizontal, Plane, BedDouble, Utensils, Eye, TrainFront, Music, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES, fmtShort, todayLocal } from '../lib/schedule'
import { AddButton, Avatar, DueTag, Editable, IconBtn, Panel, STATUSES, StatusPill, isUrgent } from '../components/ui'

const CATS = { Flights: Plane, Lodging: BedDouble, Transport: TrainFront, Dining: Utensils, Experience: Eye, Music }
const TILE_SUB = {
  requested: n => (n ? null : 'No requests out'),
  confirmed: n => (n ? null : 'Nothing confirmed yet'),
  cancelled: n => (n ? null : '—'),
}

export default function Reservations() {
  const { state, schedule, updateItem, addItem, removeItem } = useStore()
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const today = todayLocal()
  const total = state.reservations.length
  const counts = Object.fromEntries(Object.keys(STATUSES).map(k => [k, state.reservations.filter(r => r.status === k).length]))
  const list = state.reservations
    .filter(r => filter === 'all' || r.status === filter)
    .sort((x, y) => (x.deadline || '9999').localeCompare(y.deadline || '9999'))
  const upd = (r, patch, what) => updateItem('reservations', r.id, patch, what && `${what}: ${r.title}`)
  const cycleOwner = r => { const o = ['both', ...state.travelers.map(t => t.id)]; upd(r, { owner: o[(o.indexOf(r.owner) + 1) % o.length] }, 'Reassigned') }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {Object.entries(STATUSES).map(([k]) => {
          const n = counts[k]
          return (
            <button key={k} onClick={() => setFilter(filter === k ? 'all' : k)} aria-pressed={filter === k}
              className={`glass p-5 text-left transition-colors duration-base ${filter === k ? 'border-cyan' : 'hover:border-line-2'}`}>
              <span className="flex [&>*]:w-full [&>*]:justify-start"><StatusPill status={k} /></span>
              <div className={`mt-3 font-display font-wide text-[38px] font-light leading-none tabular ${k === 'to-book' && n ? 'text-amber' : n ? '' : 'text-muted'}`}>{n}</div>
              <div className="mt-2 text-[12px] text-muted">{TILE_SUB[k]?.(n) ?? `${n} of ${total}`}</div>
            </button>
          )
        })}
      </div>

      <section className="glass flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
        <span className="label">How to read status</span>
        <p className="min-w-0 flex-1 text-[13px] text-ink/85">Outlines are plans. Amber needs action. Only <b>Confirmed</b> is a filled pill, and it shows the confirmation number once one is added.</p>
        <StatusPill status="confirmed" confNo="AB12CD" />
      </section>

      <Panel pad="p-0" className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
          <h2 className="panel-title">All reservations · sorted by book-by{filter !== 'all' && <button onClick={() => setFilter('all')} className="ml-3 font-mono text-[11px] normal-case tracking-normal text-cyan underline underline-offset-4">clear filter</button>}</h2>
          <AddButton onClick={() => addItem('reservations', { title: 'New reservation', category: 'Experience', status: 'idea', day: null, opens: '', deadline: '', owner: state.settings.me, confirmation: '', link: '', note: '' }, 'Added a reservation')}>Add</AddButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left">
            <thead>
              <tr className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                <th className="w-[34%] py-3 pl-5 pr-3 font-normal">Item</th><th className="px-3 font-normal">Status</th><th className="px-3 font-normal">Booking opens</th>
                <th className="px-3 font-normal">Book by</th><th className="px-3 font-normal">Trip day</th><th className="px-3 font-normal">Owner</th>
                <th className="px-3 font-normal">Confirmation #</th><th className="pr-5" />
              </tr>
            </thead>
            <tbody>
              {list.map(r => {
                const urgent = isUrgent(r.deadline, r.status)
                const day = r.day != null ? schedule.days[r.day] : null
                const Icon = CATS[r.category] || Eye
                const color = day && day.city !== 'sandiego' ? CITIES[day.city].color : 'rgb(var(--cyan))'
                const opensText = r.opens ? (r.opens <= today ? 'Open now' : fmtShort(r.opens)) : r.deadline ? 'Open now' : '—'
                return (
                  <Fragment key={r.id}>
                    <tr className={`border-t border-line ${urgent ? 'bg-verm/10' : ''}`}>
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <label className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-bg-2" style={{ color }} title={r.category}>
                            <Icon className="h-4 w-4" strokeWidth={1.6} />
                            <select value={r.category} onChange={e => upd(r, { category: e.target.value })} aria-label="Category" className="absolute inset-0 cursor-pointer opacity-0">
                              {Object.keys(CATS).map(c => <option key={c}>{c}</option>)}
                            </select>
                          </label>
                          <div className="min-w-0">
                            <div className="text-[14px]"><Editable value={r.title} label="reservation" onSave={v => upd(r, { title: v }, 'Renamed')} /></div>
                            {urgent && <DueTag deadline={r.deadline} />}
                          </div>
                        </div>
                      </td>
                      <td className="px-3"><StatusPill status={r.status} confNo={r.confirmation} onChange={v => upd(r, { status: v }, `Marked ${STATUSES[v].label.toLowerCase()}`)} /></td>
                      <td className="whitespace-nowrap px-3 font-mono text-[12px] text-muted">
                        <Editable type="date" value={r.opens || ''} display={opensText} label="booking opens" onSave={v => upd(r, { opens: v })} />
                      </td>
                      <td className={`px-3 font-mono text-[12px] ${urgent ? 'text-verm' : ''}`}>
                        <Editable type="date" value={r.deadline || ''} display={r.deadline ? fmtShort(r.deadline) : '—'} label="book by" onSave={v => upd(r, { deadline: v })} />
                      </td>
                      <td className="px-3 font-mono text-[12px]">
                        <label className="relative inline-block cursor-pointer rounded px-1 hover:bg-raised">
                          {day ? fmtShort(day.date) : '—'}
                          <select value={r.day ?? ''} onChange={e => upd(r, { day: e.target.value === '' ? null : +e.target.value })} aria-label="Trip day" className="absolute inset-0 cursor-pointer opacity-0">
                            <option value="">—</option>
                            {schedule.days.map(d => <option key={d.index} value={d.index}>{fmtShort(d.date)} · {CITIES[d.city]?.name}</option>)}
                          </select>
                        </label>
                      </td>
                      <td className="px-3">
                        <button onClick={() => cycleOwner(r)} title={`Owner: ${r.owner === 'both' ? 'both' : state.travelers.find(t => t.id === r.owner)?.name}. Tap to change.`} className="flex h-9 w-9 items-center justify-center">
                          <Avatar who={r.owner === 'both' ? null : r.owner} size={26} />
                        </button>
                      </td>
                      <td className="px-3 font-mono text-[12px]">
                        <Editable value={r.confirmation} label="confirmation number" placeholder="—" display={r.status === 'confirmed' ? r.confirmation : ''}
                          onSave={v => upd(r, { confirmation: v, ...(v ? { status: 'confirmed' } : {}) }, v ? 'Added confirmation' : undefined)} />
                      </td>
                      <td className="pr-5">
                        <div className="flex items-center justify-end gap-1">
                          <IconBtn icon={MoreHorizontal} label="Details" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} />
                          {r.link
                            ? <a href={r.link} target="_blank" rel="noreferrer" title="Open booking link" className="flex h-9 w-9 items-center justify-center rounded-lg border border-line-2 text-ink hover:bg-raised"><ExternalLink className="h-4 w-4" strokeWidth={1.6} /></a>
                            : <button onClick={() => setOpen(r.id)} title="Add a booking link" className="flex h-9 w-9 items-center justify-center rounded-lg border border-dashed border-line-2 text-muted hover:text-ink"><ExternalLink className="h-4 w-4" strokeWidth={1.6} /></button>}
                        </div>
                      </td>
                    </tr>
                    {open === r.id && (
                      <tr className="bg-bg-2/60">
                        <td colSpan={8} className="px-5 py-4">
                          <div className="grid gap-4 text-[13px] md:grid-cols-[1fr_1fr_auto]">
                            <div><div className="label mb-1">Notes</div><Editable value={r.note} multiline placeholder="Add notes…" label="notes" onSave={v => upd(r, { note: v })} /></div>
                            <div><div className="label mb-1">Booking link</div><span className="break-all"><Editable value={r.link} placeholder="https://…" label="link" onSave={v => upd(r, { link: v })} /></span></div>
                            <button onClick={() => { removeItem('reservations', r.id, `Removed reservation ${r.title}`); setOpen(null) }} className="btn-ghost self-end text-verm hover:text-verm"><X className="h-4 w-4" strokeWidth={1.6} />Delete</button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
          {list.length === 0 && <p className="border-t border-line p-6 text-muted">Nothing with that status.</p>}
        </div>
      </Panel>
    </div>
  )
}
