import { useState } from 'react'
import { Utensils, Music, Landmark, FlaskConical, Leaf, Building2, GlassWater, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES } from '../lib/schedule'
import { ETIQUETTE } from '../data/seed'
import { AddButton, Editable, FavButton, FilterChips, IconBtn, Intro, MapLink } from '../components/ui'

const KINDS = {
  food:         { label: 'Food',           icon: Utensils },
  music:        { label: 'Music',          icon: Music },
  architecture: { label: 'Architecture',   icon: Building2 },
  science:      { label: 'Science & tech', icon: FlaskConical },
  history:      { label: 'History',        icon: Landmark },
  culture:      { label: 'Culture',        icon: Leaf },
}

export default function FoodCulture() {
  const { state, updateItem, addItem, removeItem } = useStore()
  const [kind, setKind] = useState('all')
  const [city, setCity] = useState('all')
  const list = state.experiences.filter(e => (kind === 'all' || (kind === 'fav' ? e.fav : e.kind === kind)) && (city === 'all' || e.city === city))
  const upd = (e, patch, what) => updateItem('experiences', e.id, patch, what && `${what}: ${e.title}`)

  return (
    <div>
      <Intro actions={<AddButton onClick={() => addItem('experiences', { kind: kind in KINDS ? kind : 'food', city: city !== 'all' ? city : 'tokyo', title: 'New idea', why: '', tip: '', fav: false }, 'Added a food & culture idea')}>Add</AddButton>}>
        Counters, kissaten, jazz rooms and record bins, plus architecture, science and history worth crossing town for.
      </Intro>

      <div className="glass mb-6 border-l-2 border-l-amber p-5">
        <div className="flex items-center gap-2 font-medium text-amber"><GlassWater className="h-4 w-4" strokeWidth={1.6} /> Alcohol-free, still the life of the party</div>
        <p className="mt-1.5 text-[13px] text-muted">Oolong tea is the default at any counter, and many high-end restaurants offer tea pairings if you ask. Live houses' one-drink minimum covers soft drinks. Kissaten and jazz kissa are built around coffee and listening.</p>
      </div>

      <div className="mb-5 space-y-2">
        <FilterChips value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'fav', label: 'Favorites' }, ...Object.entries(KINDS).map(([k, v]) => ({ value: k, label: v.label }))]} />
        <FilterChips value={city} onChange={setCity} options={[{ value: 'all', label: 'Everywhere' }, { value: 'tokyo', label: 'Tokyo' }, { value: 'kyoto', label: 'Kyoto' }, { value: 'osaka', label: 'Osaka · Kobe · Nara' }]} />
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(300px,1fr))]">
        {list.map(e => {
          const K = KINDS[e.kind] || KINDS.food
          return (
            <article key={e.id} className="glass flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-bg-2 text-cyan"><K.icon className="h-4 w-4" strokeWidth={1.6} /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium leading-snug"><Editable value={e.title} label="title" onSave={v => upd(e, { title: v }, 'Renamed')} /></h3>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{K.label} · <span style={{ color: CITIES[e.city]?.color }}>{CITIES[e.city]?.name}</span></div>
                </div>
                <FavButton on={e.fav} onToggle={() => upd(e, { fav: !e.fav }, e.fav ? 'Unfavorited' : 'Favorited')} />
              </div>
              <p className="mt-3 text-[13px]"><Editable value={e.why} multiline clamp label="description" onSave={v => upd(e, { why: v })} /></p>
              <p className="mt-1.5 text-[12px] text-amber"><Editable value={e.tip} multiline clamp placeholder="Add a tip…" label="tip" onSave={v => upd(e, { tip: v })} /></p>
              <div className="mt-auto flex items-center justify-between pt-3">
                <MapLink q={`${e.title} ${CITIES[e.city]?.name}`} />
                <IconBtn icon={X} label={`Delete ${e.title}`} onClick={() => removeItem('experiences', e.id, `Removed ${e.title}`)} />
              </div>
            </article>
          )
        })}
      </div>

      <section className="mt-10">
        <h2 className="panel-title mb-3">Etiquette</h2>
        <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 scrollbar-hide">
          {ETIQUETTE.map((t, i) => (
            <div key={t} className="w-[230px] shrink-0 rounded-card border border-line bg-surface p-4">
              <div className="font-mono text-[10px] text-cyan">{String(i + 1).padStart(2, '0')}</div>
              <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-muted">{t}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
