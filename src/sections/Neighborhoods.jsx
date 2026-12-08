import { useState } from 'react'
import { BedDouble, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES } from '../lib/schedule'
import { AddButton, Editable, FavButton, FilterChips, IconBtn, Intro, MapLink, PhotoSlot } from '../components/ui'

export default function Neighborhoods() {
  const { state, updateItem, addItem, removeItem } = useStore()
  const [city, setCity] = useState('all')
  const list = state.neighborhoods
    .filter(n => city === 'all' || (city === 'fav' ? n.fav : n.city === city))
    .sort((a, b) => b.match - a.match)
  const upd = (n, patch, what) => updateItem('neighborhoods', n.id, patch, what && `${what}: ${n.name}`)

  return (
    <div>
      <Intro actions={<AddButton onClick={() => addItem('neighborhoods', { city: ['tokyo', 'kyoto', 'osaka'].includes(city) ? city : 'tokyo', name: 'New neighborhood', jp: '', match: 3, fav: false, stay: false, vibe: '', why: '', highlights: '' }, 'Added a neighborhood')}>Add</AddButton>}>
        Ranked by how much each feels like North Park or creative Berlin: independent cafés, records, live music, walkable streets.
      </Intro>
      <div className="mb-5"><FilterChips value={city} onChange={setCity} options={[
        { value: 'all', label: 'All' }, { value: 'fav', label: 'Favorites' }, { value: 'tokyo', label: 'Tokyo' }, { value: 'kyoto', label: 'Kyoto' }, { value: 'osaka', label: 'Osaka & Kobe' },
      ]} /></div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(300px,1fr))]">
        {list.map(n => (
          <article key={n.id} className="glass flex flex-col overflow-hidden">
            <PhotoSlot className="h-32" kanji={n.jp?.slice(0, 2)} caption={`${CITIES[n.city]?.name} · ${n.jp}`} />
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start gap-2">
                <h3 className="min-w-0 flex-1 font-display font-wide text-[18px] font-normal leading-tight"><Editable value={n.name} label="name" onSave={v => upd(n, { name: v }, 'Renamed')} /></h3>
                <FavButton on={n.fav} onToggle={() => upd(n, { fav: !n.fav }, n.fav ? 'Unfavorited' : 'Favorited')} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Match value={n.match} onChange={v => upd(n, { match: v }, `Rated ${v}/5`)} />
                <button onClick={() => upd(n, { stay: !n.stay })} aria-pressed={!!n.stay}
                  className={`chip ${n.stay ? 'border-amber text-amber' : 'border-dashed border-line-2 text-muted'}`}>
                  <BedDouble className="h-3 w-3" strokeWidth={2} />{n.stay ? 'Good base' : 'Base?'}
                </button>
              </div>
              <div className="mt-3 font-medium"><Editable value={n.vibe} placeholder="Vibe…" label="vibe" onSave={v => upd(n, { vibe: v })} /></div>
              <p className="mt-1 text-[13px] text-muted"><Editable value={n.why} multiline clamp label="why" onSave={v => upd(n, { why: v })} /></p>
              <div className="mt-3">
                <Editable value={n.highlights} multiline placeholder="Highlights, separated by ·" label="highlights" onSave={v => upd(n, { highlights: v })}
                  display={n.highlights ? <span className="flex flex-wrap gap-1.5">{n.highlights.split('·').map(h => h.trim()).filter(Boolean).map(h => <span key={h} className="chip border-line-2 text-ink">{h}</span>)}</span> : ''} />
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <MapLink q={`${n.name}, ${CITIES[n.city]?.name}, Japan`} />
                <IconBtn icon={X} label={`Delete ${n.name}`} onClick={() => removeItem('neighborhoods', n.id, `Removed neighborhood ${n.name}`)} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

function Match({ value, onChange }) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={`North Park match ${value} of 5`}>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(i => (
          <button key={i} onClick={() => onChange(i)} aria-label={`Set match ${i} of 5`}
            className={`h-2 w-5 rounded-full transition-colors duration-base ${i <= value ? 'bg-cyan dark:shadow-glow-cyan' : 'bg-line-2 hover:bg-cyan/40'}`} />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">NP match</span>
    </div>
  )
}
