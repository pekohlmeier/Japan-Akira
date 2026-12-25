import { useState } from 'react'
import { Plane, Lightbulb, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtDate } from '../lib/schedule'
import { AddButton, Editable, ExtLink, FilterChips, IconBtn, Intro, Panel, StarButton, StatusPill, useMoney } from '../components/ui'

export default function Flights() {
  const { state, schedule, updateItem, addItem, removeItem } = useStore()
  const money = useMoney()
  const [filter, setFilter] = useState('all')
  const list = state.flights.filter(f => filter === 'all' || (filter === 'lead' ? f.fav : f.status === filter))
  const upd = (f, patch, what) => updateItem('flights', f.id, patch, what && `${what}: ${f.airline} (${f.route})`)

  return (
    <div>
      <Intro actions={<AddButton onClick={() => addItem('flights', { direction: 'both', airline: 'New option', route: 'SAN ⇄ TYO', flights: '', outbound: '', inbound: '', cabin: 'Business', alt: '', pricePP: 0, stops: '', status: 'idea', fav: false, notes: '', link: '' }, 'Added a flight option')}>Add option</AddButton>}>
        Out {fmtDate(state.trip.departDate)}, home {fmtDate(state.trip.returnDate)}. Prices are per person, round trip. Only options marked Confirmed are booked; the rest are estimates.
      </Intro>

      <div className="mb-5"><FilterChips value={filter} onChange={setFilter} options={[
        { value: 'all', label: 'All' }, { value: 'lead', label: 'Lead' }, { value: 'shortlist', label: 'Shortlist' }, { value: 'confirmed', label: 'Confirmed' },
      ]} /></div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {list.map(f => f.status === 'cancelled' ? (
            <div key={f.id} className="glass flex items-center gap-3 px-5 py-3 text-muted">
              <span className="flex-1 truncate line-through">{f.airline} · {f.route}</span>
              <StatusPill status={f.status} onChange={v => upd(f, { status: v }, `Marked ${v}`)} />
              <IconBtn icon={X} label="Delete option" onClick={() => removeItem('flights', f.id, `Removed flight option ${f.airline}`)} />
            </div>
          ) : (
            <article key={f.id} className={`glass p-5 ${f.fav ? 'border-cyan/60' : ''}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-bg-2 text-cyan"><Plane className="h-4 w-4" strokeWidth={1.6} /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-wide text-[18px] font-normal"><Editable value={f.airline} label="airline" onSave={v => upd(f, { airline: v }, 'Renamed flight')} /></h3>
                  <div className="text-[13px] text-muted"><Editable value={f.route} label="route" onSave={v => upd(f, { route: v })} /> · <Editable value={f.stops} placeholder="stops" label="stops" onSave={v => upd(f, { stops: v })} /></div>
                </div>
                <StarButton on={f.fav} label="Lead option" onToggle={() => upd(f, { fav: !f.fav }, f.fav ? 'Removed lead flag' : 'Marked as lead option')} />
                <StatusPill status={f.status} confNo={f.confirmation} onChange={v => upd(f, { status: v }, `Marked ${v}`)} />
              </div>

              <dl className="mt-4 grid grid-cols-[84px_minmax(0,1fr)] gap-x-3 gap-y-1.5 font-mono text-[12px]">
                <dt className="label pt-0.5">Flights</dt><dd><Editable value={f.flights} placeholder="[FLT#]" label="flight numbers" onSave={v => upd(f, { flights: v })} /></dd>
                <dt className="label pt-0.5">Out</dt><dd><Editable value={f.outbound} label="outbound" onSave={v => upd(f, { outbound: v })} /></dd>
                <dt className="label pt-0.5">Back</dt><dd><Editable value={f.inbound} label="return" onSave={v => upd(f, { inbound: v })} /></dd>
                <dt className="label pt-0.5">Cabin</dt><dd><Editable value={f.cabin} label="cabin" onSave={v => upd(f, { cabin: v })} />{f.alt ? <span className="text-muted"> · alt <Editable value={f.alt} label="alternative cabin" onSave={v => upd(f, { alt: v })} /></span> : null}</dd>
                {f.seats != null && <><dt className="label pt-0.5">Seats</dt><dd><Editable value={f.seats} label="seats" onSave={v => upd(f, { seats: v })} /></dd></>}
                {f.status === 'confirmed' && <><dt className="label pt-0.5">Conf #</dt><dd><Editable value={f.confirmation} placeholder="add" label="confirmation" onSave={v => upd(f, { confirmation: v }, 'Added confirmation')} /></dd></>}
              </dl>

              <p className="mt-3 text-[13px] text-muted"><Editable value={f.notes} multiline clamp placeholder="Notes…" label="notes" onSave={v => upd(f, { notes: v })} /></p>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
                <div className="font-mono">
                  <div className="text-[20px]"><Editable type="number" value={f.pricePP} display={f.pricePP ? money(f.pricePP, true) : 'Points'} label="price per person" onSave={v => upd(f, { pricePP: v }, `Price → $${v}`)} /><span className="text-[11px] text-muted"> /person</span></div>
                  <div className="text-[11px] text-muted">{f.priceNote
                    ? <Editable value={f.priceNote} label="price note" onSave={v => upd(f, { priceNote: v })} />
                    : f.pricePP ? `${money(f.pricePP * 2)} for two` : 'plus taxes and fees'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <ExtLink href={f.link}>Check</ExtLink>
                  <IconBtn icon={X} label="Delete option" onClick={() => removeItem('flights', f.id, `Removed flight option ${f.airline}`)} />
                </div>
              </div>
            </article>
          ))}
        </div>

        <Panel title="Strategy" icon={Lightbulb} className="h-fit lg:sticky lg:top-6">
          <ul className="space-y-4 text-[13px] text-muted">
            <li><span className="text-ink">Paul is booked.</span> United via SFO into Haneda, Basic Economy, $1,170.43 paid. Seat 35G on both long-haul flights.</li>
            <li><span className="text-ink">Loup next.</span> Book the same four flights. To sit together, pick or pay for the seat next to 35G on UA875 and UA876.</li>
            <li><span className="text-ink">Short hop, short connection.</span> 1h 05m at SFO on the way out. Both flights are on one ticket, so United rebooks you if the first one runs late.</li>
            <li><span className="text-ink">Customs at SFO coming home.</span> Clear immigration, collect and re-check bags, then security again. The 5h 20m layover covers it.</li>
            <li><span className="text-ink">Date line.</span> Leave {fmtDate(state.trip.departDate)}, land {fmtDate(schedule.arrival)}. Coming home you land the same calendar day.</li>
            <li><span className="text-ink">Haneda, not Narita.</span> About 45 min to Shibuya, so no long airport train on either end.</li>
          </ul>
        </Panel>
      </div>
    </div>
  )
}
