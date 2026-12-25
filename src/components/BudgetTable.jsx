import { Pencil, Bookmark, Check, X } from 'lucide-react'
import { useStore, lineAmount } from '../lib/store'
import { stayNights } from '../lib/schedule'
import { Avatar, AvatarPair, Editable, IconBtn, useMoney } from './ui'

// Stored category → label and color shown in the app (labels follow the design).
export const CATEGORIES = {
  Flights:     { label: 'Flights',     color: 'rgb(var(--cyan))' },
  Lodging:     { label: 'Stays',       color: 'rgb(var(--amber))' },
  Food:        { label: 'Food',        color: 'rgb(var(--osaka))' },
  Transport:   { label: 'Trains',      color: 'rgb(var(--fuji))' },
  Experiences: { label: 'Experiences', color: 'rgb(var(--verm))' },
  Shopping:    { label: 'Personal',    color: 'rgb(var(--muted))' },
  Prep:        { label: 'Prep',        color: 'rgb(var(--text) / .35)' },
  Settlement:  { label: 'Settlement',  color: 'rgb(var(--muted) / .5)' },
}
const BSTATUS = {
  estimate: { label: 'Estimate', icon: Pencil,   cls: 'border-dashed border-line-2 text-muted' },
  booked:   { label: 'Booked',   icon: Bookmark, cls: 'border-line-2 text-ink' },
  paid:     { label: 'Paid',     icon: Check,    cls: 'border-ink bg-ink text-bg font-semibold' },
}
const ORDER = ['estimate', 'booked', 'paid']

export default function BudgetTable() {
  const { state, schedule, updateItem, removeItem, traveler } = useStore()
  const money = useMoney()
  const ids = state.travelers.map(t => t.id)
  const upd = (it, patch, what) => updateItem('budget', it.id, patch, what && `${what}: ${it.label}`)
  const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length]

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px] text-left">
        <thead>
          <tr className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            <th className="py-3 pl-5 pr-3 font-normal">Item</th><th className="px-3 font-normal">Category</th>
            <th className="px-3 text-right font-normal">Amount</th><th className="px-3 font-normal">Split</th>
            <th className="px-3 font-normal">Status</th><th className="px-3 font-normal">Paid by</th><th className="w-12 pr-4" />
          </tr>
        </thead>
        <tbody>
          {state.budget.map(it => {
            const inactive = it.stayId && !schedule.stays.some(s => s.id === it.stayId)
            const amt = lineAmount(it, schedule)
            const S = BSTATUS[it.status] || BSTATUS.estimate
            const nights = it.stayId ? stayNights(schedule, it.stayId) : 0
            return (
              <tr key={it.id} className={`group border-t border-line transition-colors duration-base hover:bg-raised/40 ${inactive || it.category === 'Settlement' ? 'opacity-50' : ''}`}>
                <td className="py-3 pl-5 pr-3 text-[14px]">
                  <Editable value={it.label} label="item" onSave={v => upd(it, { label: v })} />
                  {it.stayId && (
                    <div className="font-mono text-[11px] text-muted">
                      {inactive ? 'Fuji night is off · not counted' : <>{nights} night{nights > 1 ? 's' : ''} × <Editable type="number" value={it.rate} display={money(it.rate)} label="nightly rate" onSave={v => upd(it, { rate: v }, 'Updated nightly rate')} /></>}
                    </div>
                  )}
                </td>
                <td className="px-3 text-[14px]">
                  <label className="relative inline-flex cursor-pointer items-center gap-2 rounded px-1 hover:bg-raised">
                    {CATEGORIES[it.category]?.label || it.category}
                    <select value={it.category} onChange={e => upd(it, { category: e.target.value })} aria-label="Category" className="absolute inset-0 cursor-pointer opacity-0">
                      {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
                    </select>
                  </label>
                </td>
                <td className="px-3 text-right font-mono text-[13px] tabular">
                  {it.stayId ? money(amt, true) : <Editable type="number" value={it.amount} display={money(it.amount, true)} label="amount" onSave={v => upd(it, { amount: v }, `Amount → $${v}`)} />}
                </td>
                <td className="px-3">
                  <button onClick={() => upd(it, { split: cycle(['even', ...ids], it.split) })} title="Change split" className="inline-flex min-h-[36px] items-center gap-2 rounded-lg px-1.5 text-[13px] hover:bg-raised">
                    {it.split === 'even' ? <><AvatarPair size={20} />50 / 50</> : <><Avatar who={it.split} size={20} />{traveler(it.split)?.name} only</>}
                  </button>
                </td>
                <td className="px-3">
                  <button onClick={() => { const n = cycle(ORDER, it.status); upd(it, { status: n }, `Marked ${n}`) }} title="Change status" className={`chip ${S.cls}`}>
                    <S.icon className="h-3 w-3" strokeWidth={2} />{S.label}
                  </button>
                </td>
                <td className="px-3">
                  <button onClick={() => upd(it, { paidBy: cycle([null, ...ids], it.paidBy ?? null) })} title="Who paid? Tap to change."
                    className="flex h-9 min-w-[36px] items-center justify-center rounded-lg font-mono text-muted hover:bg-raised">
                    {it.paidBy ? <Avatar who={it.paidBy} size={24} /> : '–'}
                  </button>
                </td>
                <td className="pr-4 text-right">
                  <IconBtn icon={X} label={`Delete ${it.label}`} className="sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" onClick={() => removeItem('budget', it.id, `Removed budget line ${it.label}`)} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
