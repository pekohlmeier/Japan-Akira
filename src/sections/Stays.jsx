import { useState } from 'react'
import { BedDouble, AlertTriangle, X, Star } from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES, fmtDate } from '../lib/schedule'
import { AddButton, CityBadge, Editable, ExtLink, FavButton, FilterChips, IconBtn, Intro, MapLink, StatusPill, useMoney } from '../components/ui'

const TIERS = { splurge: 'border-verm/70 text-verm', premium: 'border-amber text-amber', value: 'border-cyan/70 text-cyan' }
const bedsOk = b => /twin|separate|two|\b[2-9] (single|double)/i.test(b || '')
// Older options have no `kind`; whole-house rentals read as rentals, everything else as a hotel.
const kindOf = h => h.kind || (/rental|townhouse/i.test(h.type || '') ? 'rental' : 'hotel')
const KINDS = { airbnb: { label: 'Airbnb', cls: 'border-verm/70 text-verm' }, rental: { label: 'Rental', cls: 'border-verm/70 text-verm' }, hotel: { label: 'Hotel', cls: 'border-line-2 text-ink' } }
const RANK = { confirmed: 0, requested: 1, 'to-book': 2, shortlist: 3, idea: 4, cancelled: 5 }
const byPick = (a, b) => (b.fav - a.fav) || ((RANK[a.status] ?? 9) - (RANK[b.status] ?? 9))

export default function Stays() {
  const { state, schedule, updateItem, addItem, removeItem, set } = useStore()
  const money = useMoney()
  const upd = (h, patch, what) => updateItem('accommodations', h.id, patch, what && `${what}: ${h.name}`)
  const [kind, setKind] = useState('all')

  return (
    <div>
      <Intro>Two proper beds or separate rooms, always. Dates follow the itinerary. Prices were checked Dec 25 for your exact dates: Airbnb prices are the trip totals Airbnb showed, and hotel prices are Google's lowest nightly rate, so a twin room can cost a little more. Nothing here is booked; mark an option Confirmed once it is.</Intro>

      <div className="mb-6"><FilterChips value={kind} onChange={setKind} options={[
        { value: 'all', label: 'All' }, { value: 'airbnb', label: 'Airbnb & rentals' }, { value: 'hotel', label: 'Hotels' },
      ]} /></div>

      {!state.trip.fujiRyokan && (
        <div className="glass mb-8 flex flex-wrap items-center justify-between gap-3 border-city-fuji/50 p-4">
          <span><span className="font-jp text-city-fuji">河口湖</span> <span className="text-muted">Optional: trade the last first-stay Tokyo night for a Fuji-view ryokan.</span></span>
          <button className="btn-outline" onClick={() => set('trip.fujiRyokan', true, 'Added the Fuji-view ryokan night')}>Add ryokan night</button>
        </div>
      )}

      <div className="space-y-10">
        {schedule.stays.map(stay => {
          const all = state.accommodations.filter(h => h.stayId === stay.id)
          const chosen = all.find(h => h.status === 'confirmed')
          const opts = all.filter(h => kind === 'all' || (kind === 'hotel' ? kindOf(h) === 'hotel' : kindOf(h) !== 'hotel')).sort(byPick)
          return (
            <section key={stay.id}>
              <header className="sticky top-0 z-10 -mx-2 mb-4 flex flex-wrap items-center gap-3 border-b border-line bg-bg/85 px-2 py-3 backdrop-blur-glass">
                <CityBadge city={stay.city} size="lg" />
                <span className="font-mono text-[12px] text-muted">{fmtDate(stay.checkIn)} → {fmtDate(stay.checkOut)} · {stay.nights}n</span>
                {stay.label && <span className="text-[13px] text-muted">{stay.label}</span>}
                <span className="ml-auto flex items-center gap-2">
                  {chosen ? <StatusPill status="confirmed" confNo={chosen.confirmation} /> : <span className="chip border-amber font-mono uppercase tracking-[0.14em] text-amber">Unbooked</span>}
                  <AddButton onClick={() => addItem('accommodations', { stayId: stay.id, kind: kind === 'airbnb' ? 'airbnb' : 'hotel', name: 'New option', area: '', type: '', beds: 'Twin beds', rate: 0, tier: 'premium', status: 'idea', fav: false, why: '', link: '' }, `Added a stay option for ${CITIES[stay.city].name}`)}>Option</AddButton>
                </span>
              </header>

              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(300px,1fr))]">
                {opts.map(h => (
                  <article key={h.id} className={`glass flex flex-col p-5 ${h.status === 'confirmed' ? 'border-verm/60' : ''}`}>
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                        <label className={`chip relative cursor-pointer font-mono uppercase tracking-[0.12em] ${KINDS[kindOf(h)].cls}`}>
                          {KINDS[kindOf(h)].label}
                          <select value={kindOf(h)} onChange={e => upd(h, { kind: e.target.value })} aria-label="Kind" className="absolute inset-0 cursor-pointer opacity-0">
                            <option value="hotel">Hotel</option><option value="airbnb">Airbnb</option><option value="rental">Rental</option>
                          </select>
                        </label>
                        <label className={`chip relative cursor-pointer font-mono uppercase tracking-[0.12em] ${TIERS[h.tier] || TIERS.premium}`}>
                          {h.tier}
                          <select value={h.tier} onChange={e => upd(h, { tier: e.target.value })} aria-label="Tier" className="absolute inset-0 cursor-pointer opacity-0">
                            <option value="splurge">Splurge</option><option value="premium">Premium</option><option value="value">Value</option>
                          </select>
                        </label>
                        </div>
                        <h3 className="mt-2 font-display font-wide text-[18px] font-normal leading-tight"><Editable value={h.name} label="name" onSave={v => upd(h, { name: v }, 'Renamed stay')} /></h3>
                        <div className="text-[13px] text-muted"><Editable value={h.area} placeholder="Area" label="area" onSave={v => upd(h, { area: v })} /> · <Editable value={h.type} placeholder="Type" label="type" onSave={v => upd(h, { type: v })} /></div>
                      </div>
                      <FavButton on={h.fav} onToggle={() => upd(h, { fav: !h.fav }, h.fav ? 'Unfavorited' : 'Favorited')} />
                    </div>
                    {h.rating && <div className="mt-2 flex items-center gap-1.5 font-mono text-[12px] text-muted"><Star className="h-3.5 w-3.5 text-amber" strokeWidth={1.6} fill="currentColor" /><Editable value={h.rating} label="rating" onSave={v => upd(h, { rating: v })} /> on {kindOf(h) === 'airbnb' ? 'Airbnb' : 'Google'}</div>}
                    <div className={`mt-3 flex items-center gap-1.5 text-[13px] ${bedsOk(h.beds) ? 'text-cyan' : 'text-amber'}`}>
                      {bedsOk(h.beds) ? <BedDouble className="h-4 w-4" strokeWidth={1.6} /> : <AlertTriangle className="h-4 w-4" strokeWidth={1.6} />}
                      <Editable value={h.beds} label="bed setup" onSave={v => upd(h, { beds: v })} />
                    </div>
                    {!bedsOk(h.beds) && <p className="text-[12px] text-amber">Confirm twin beds or separate rooms.</p>}
                    <p className="mt-2 text-[13px] text-muted"><Editable value={h.why} multiline clamp placeholder="Why this one?" label="notes" onSave={v => upd(h, { why: v })} /></p>
                    <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
                      <div className="font-mono">
                        <div className="text-[18px]"><Editable type="number" value={h.rate} display={money(h.rate)} label="nightly rate" onSave={v => upd(h, { rate: v }, `Nightly rate → $${v}`)} /><span className="text-[11px] text-muted"> /night</span></div>
                        <div className="text-[11px] text-muted">{money(h.rate * stay.nights)} total · {money((h.rate * stay.nights) / 2)} each</div>
                      </div>
                      <StatusPill status={h.status} confNo={h.confirmation} onChange={v => upd(h, { status: v }, `Marked ${v}`)} />
                    </div>
                    {h.status === 'confirmed' && (
                      <div className="mt-2 font-mono text-[12px]"><span className="label mr-2">Conf #</span><Editable value={h.confirmation} placeholder="add" label="confirmation" onSave={v => upd(h, { confirmation: v }, 'Added confirmation')} /></div>
                    )}
                    <div className="mt-2 flex items-center gap-3">
                      <MapLink q={kindOf(h) === 'airbnb' ? `${h.area} ${CITIES[stay.city].name}` : `${h.name} ${h.area} ${CITIES[stay.city].name}`} />
                      <ExtLink href={h.link}>{kindOf(h) === 'airbnb' ? 'Listing' : kindOf(h) === 'hotel' && /google\.com\/travel/.test(h.link || '') ? 'Prices' : 'Site'}</ExtLink>
                      <IconBtn icon={X} className="ml-auto" label={`Delete ${h.name}`} onClick={() => removeItem('accommodations', h.id, `Removed stay option ${h.name}`)} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
