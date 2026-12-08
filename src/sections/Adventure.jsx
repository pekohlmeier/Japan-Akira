import { Snowflake, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES, fmtDate, fmtShort } from '../lib/schedule'
import { WEATHER } from '../data/seed'
import { AddButton, Editable, FavButton, IconBtn, Intro, MapLink, PhotoSlot, StarButton } from '../components/ui'

const difficulty = level => {
  const l = (level || '').toLowerCase()
  if (l.includes('hard')) return 3
  if (l.includes('moderate')) return 2
  return 1
}

export default function Adventure() {
  const { state, schedule, updateItem, addItem, removeItem } = useStore()
  const upd = (a, patch, what) => updateItem('adventures', a.id, patch, what && `${what}: ${a.title}`)
  const sorted = [...state.adventures].sort((x, y) => (y.top - x.top) || ((x.day ?? 99) - (y.day ?? 99)))

  return (
    <div>
      <Intro actions={<AddButton onClick={() => addItem('adventures', { title: 'New adventure', city: 'tokyo', day: null, top: false, fav: false, stats: '', level: '', why: '', tips: '' }, 'Added an adventure')}>Add</AddButton>}>
        Four signature mountain days plus sport and movement. Late February brings crisp air, clear Fuji views and possible ice up high.
      </Intro>

      <div className="-mx-1 mb-8 flex gap-3 overflow-x-auto px-1 pb-1 scrollbar-hide">
        {Object.entries(WEATHER).filter(([c]) => schedule.destinations.includes(c)).map(([c, w]) => (
          <div key={c} className="glass min-w-[220px] flex-1 p-4">
            <div className="flex items-center justify-between">
              <span className="font-jp text-[15px] font-bold" style={{ color: CITIES[c].color }}>{CITIES[c].jp}</span>
              <Snowflake className="h-4 w-4 text-muted" strokeWidth={1.6} />
            </div>
            <div className="mt-1 font-mono text-[15px]">{w.high}</div>
            <div className="font-mono text-[11px] text-muted">low {w.low}</div>
            <p className="mt-1 text-[12px] text-muted">{w.note}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]">
        {sorted.map(a => {
          const day = a.day != null ? schedule.days[a.day] : null
          const dots = difficulty(a.level)
          return (
            <article key={a.id} className={`glass flex flex-col overflow-hidden ${a.top ? 'border-cyan/50' : ''}`}>
              <PhotoSlot className="h-28" kanji="山" caption={`${CITIES[a.city]?.name}${day ? ' · ' + fmtShort(day.date) : ''}`} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start gap-1">
                  <h3 className="min-w-0 flex-1 font-display font-wide text-[17px] font-normal leading-snug"><Editable value={a.title} label="title" onSave={v => upd(a, { title: v }, 'Renamed')} /></h3>
                  <StarButton on={a.top} onToggle={() => upd(a, { top: !a.top }, a.top ? 'Removed from top picks' : 'Added to top picks')} />
                  <FavButton on={a.fav} onToggle={() => upd(a, { fav: !a.fav })} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[12px]">
                  <Editable value={a.stats} placeholder="distance · time" label="stats" onSave={v => upd(a, { stats: v })} />
                  <span className="flex items-center gap-1.5" title={a.level}>
                    {[1, 2, 3].map(i => <span key={i} className={`h-2 w-2 rounded-full ${i <= dots ? 'bg-amber' : 'bg-line-2'}`} />)}
                    <span className="text-muted"><Editable value={a.level} placeholder="level" label="difficulty" onSave={v => upd(a, { level: v })} /></span>
                  </span>
                </div>
                <p className="mt-3 text-[13px]"><Editable value={a.why} multiline clamp label="description" onSave={v => upd(a, { why: v })} /></p>
                <p className="mt-2 text-[12px] text-muted"><span className="label mr-1">Tips</span><Editable value={a.tips} multiline clamp placeholder="Add tips…" label="tips" onSave={v => upd(a, { tips: v })} /></p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  <label className="flex items-center gap-2">
                    <span className="label">Day</span>
                    <select value={a.day ?? ''} onChange={e => upd(a, { day: e.target.value === '' ? null : +e.target.value }, 'Scheduled')}
                      className={`h-8 rounded-chip border bg-transparent px-2 font-mono text-[11px] ${day ? 'border-cyan text-cyan' : 'border-line-2 text-muted'}`}>
                      <option value="" className="bg-surface">Flexible</option>
                      {schedule.days.map(d => <option key={d.index} value={d.index} className="bg-surface">{fmtDate(d.date)} · {CITIES[d.city]?.name}</option>)}
                    </select>
                  </label>
                  <span className="flex items-center gap-1">
                    <MapLink q={`${a.title.split(':')[0].split('→')[0]} Japan`} />
                    <IconBtn icon={X} label={`Delete ${a.title}`} onClick={() => removeItem('adventures', a.id, `Removed adventure ${a.title}`)} />
                  </span>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <section className="mt-12 opacity-60 transition-opacity duration-base hover:opacity-100">
        <h2 className="panel-title mb-1">Future destinations</h2>
        <p className="mb-4 text-[13px] text-muted">Cut from this trip to keep logistics simple. Saved for next time.</p>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          {state.futureDestinations.map(f => (
            <div key={f.id} className="rounded-card border border-line p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{f.name}</span><span className="font-jp text-muted">{f.jp}</span>
              </div>
              <p className="mt-1 text-[13px] text-muted">{f.why}</p>
              <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{f.when}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
