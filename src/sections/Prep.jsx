import { useState } from 'react'
import { Check, Volume2, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { diffDays, fmtShort, todayLocal } from '../lib/schedule'
import { PHRASES } from '../data/seed'
import { AddButton, Avatar, Editable, FilterChips, IconBtn, Intro, Panel } from '../components/ui'

const CATS = ['Documents', 'Money', 'Tech', 'Health', 'Packing', 'Home', 'Surprise']

export default function Prep() {
  const { state, updateItem, addItem, removeItem, traveler } = useStore()
  const [who, setWho] = useState('all')
  const today = todayLocal()
  const items = state.prep.filter(p => who === 'all' || p.owner === who || p.owner === 'both')
  const done = items.filter(p => p.done).length
  const pct = Math.round((done / (items.length || 1)) * 100)
  const R = 52, C = 2 * Math.PI * R

  const speak = text => {
    if (!('speechSynthesis' in window)) return
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ja-JP'; u.rate = 0.85
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u)
  }

  return (
    <div className="space-y-6">
      <Intro actions={<AddButton onClick={() => addItem('prep', { category: 'Packing', title: 'New task', due: '2027-02-15', done: false, owner: 'both' }, 'Added a prep task')}>Add task</AddButton>}>
        Documents, money, tech, health and packing, with owners and due dates. Open items appear in the Overview deadlines.
      </Intro>

      <section className="glass flex flex-col gap-6 p-6 md:flex-row md:items-center">
        <div className="relative h-[120px] w-[120px] shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="6" />
            <circle cx="60" cy="60" r={R} fill="none" stroke="rgb(var(--cyan))" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={`${(pct / 100) * C} ${C}`} className="route-glow" style={{ color: 'rgb(var(--cyan))', transition: 'stroke-dasharray 420ms cubic-bezier(.2,.7,.2,1)' }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display font-wide text-[28px] font-light tabular">{pct}%</span>
        </div>
        <div className="flex-1">
          <div className="font-display font-wide text-display-sm font-light">{done} of {items.length} done</div>
          <p className="mt-1 text-[13px] text-muted">US passport holders can visit Japan visa-free for up to 90 days.</p>
        </div>
        <FilterChips value={who} onChange={setWho} options={[{ value: 'all', label: 'Everyone' }, ...state.travelers.map(t => ({ value: t.id, label: t.name }))]} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {CATS.map(cat => {
          const list = items.filter(p => p.category === cat)
          if (!list.length) return null
          return (
            <Panel key={cat} title={cat}>
              <ul className="divide-y divide-line">
                {list.map(p => {
                  const days = diffDays(today, p.due)
                  const soon = !p.done && days <= 14
                  return (
                    <li key={p.id} className="group flex items-start gap-3 py-3">
                      <button role="checkbox" aria-checked={p.done} aria-label={p.title}
                        onClick={() => updateItem('prep', p.id, { done: !p.done }, `${p.done ? 'Unchecked' : 'Checked off'}: ${p.title}`)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-base ${p.done ? 'border-cyan bg-cyan text-on-accent' : 'border-line-2 hover:border-cyan'}`}>
                        {p.done && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                      </button>
                      <div className={`min-w-0 flex-1 text-[13px] ${p.done ? 'text-muted line-through' : ''}`}>
                        <Editable value={p.title} multiline label="task" onSave={v => updateItem('prep', p.id, { title: v })} />
                        <div className={`mt-1 font-mono text-[11px] ${soon ? 'text-verm' : 'text-muted'}`}>
                          <Editable type="date" value={p.due} label="due date" onSave={v => v && updateItem('prep', p.id, { due: v })}
                            display={`${fmtShort(p.due)}${soon ? (days < 0 ? ' · overdue' : ` · ${days}d`) : ''}`} />
                        </div>
                      </div>
                      <button title={p.owner === 'both' ? 'Both (tap to change)' : `${traveler(p.owner)?.name} (tap to change)`} className="flex h-9 w-9 items-center justify-center"
                        onClick={() => { const o = ['both', ...state.travelers.map(t => t.id)]; updateItem('prep', p.id, { owner: o[(o.indexOf(p.owner) + 1) % o.length] }) }}>
                        <Avatar who={p.owner === 'both' ? null : p.owner} size={24} />
                      </button>
                      <IconBtn icon={X} label={`Delete ${p.title}`} className="sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" onClick={() => removeItem('prep', p.id, `Removed task: ${p.title}`)} />
                    </li>
                  )
                })}
              </ul>
            </Panel>
          )
        })}
      </div>

      <Panel title="Pocket phrases">
        <ul className="grid gap-3 md:grid-cols-2">
          {PHRASES.map(p => (
            <li key={p.en} className="flex items-start gap-3 rounded-xl border border-line p-3">
              <button onClick={() => speak(p.jp)} aria-label={`Hear: ${p.en}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-cyan hover:bg-cyan/10">
                <Volume2 className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <div className="min-w-0">
                <div className="font-jp text-[20px] leading-snug">{p.jp}</div>
                <div className="font-mono text-[12px] text-cyan">{p.ro}</div>
                <div className="text-[12px] text-muted">{p.en}</div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
