import { Scale } from 'lucide-react'
import { useStore, lineAmount } from '../lib/store'
import { AddButton, Avatar, Editable, Panel, StatTile, useMoney } from '../components/ui'
import BudgetTable, { CATEGORIES } from '../components/BudgetTable'

export default function Budget() {
  const { state, schedule, budget, addItem, set, traveler } = useStore()
  const money = useMoney()
  const [a, b] = budget.ids
  const cats = Object.entries(budget.byCat).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1])
  const pct = Math.round((budget.committed / (budget.total || 1)) * 100)
  const target = Number(state.settings.targetPP) || 0
  const personal = id => state.budget.some(i => i.split === id && i.category !== 'Settlement')

  const owes = budget.owes // > 0: b owes a
  const debtor = owes >= 0 ? b : a
  const creditor = owes >= 0 ? a : b
  const amount = Math.abs(owes)
  const settled = amount < 1
  const frontedBy = id => state.budget.filter(i => i.paidBy === id && ['paid', 'booked'].includes(i.status) && i.category !== 'Settlement' && lineAmount(i, schedule) > 0).length

  // A settlement is a repayment: the debtor "pays" an amount that is entirely the creditor's share.
  const markSettled = () => addItem('budget', {
    category: 'Settlement', label: `${traveler(debtor).name} paid back ${traveler(creditor).name}`,
    amount: Math.round(amount), split: creditor, paidBy: debtor, status: 'paid',
  }, `Settled up: ${traveler(debtor).name} → ${traveler(creditor).name} ${money(amount)}`)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="Trip total" value={money(budget.total)}>
          <div className="text-[12px] text-muted">
            Estimate for two · target <span className="font-mono text-ink"><Editable type="number" value={target} display={money(target)} label="per-person target"
              onSave={v => set('settings.targetPP', Number(v) || 0, `Per-person target → $${v}`)} /></span> each
          </div>
        </StatTile>
        {[a, b].map(id => {
          const share = budget.per[id]
          const over = target > 0 && share > target
          return (
            <StatTile key={id} label={`${traveler(id).name}'s share`} value={money(share)} accent={over ? 'text-verm' : ''}
              sub={personal(id) ? 'Half of shared + personal' : 'Half of shared'}>
              {target > 0 && <>
                <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className={`h-full ${over ? 'bg-verm' : 'bg-cyan'}`} style={{ width: `${Math.min(100, (share / target) * 100)}%` }} /></div>
                <div className={`mt-2 text-[12px] ${over ? 'text-verm' : 'text-muted'}`}>
                  {over ? `${money(share - target)} over the ${money(target)} target` : `${money(target - share)} left of ${money(target)}`}
                </div>
              </>}
            </StatTile>
          )
        })}
        <StatTile label="Committed vs estimate" value={money(budget.committed)}>
          <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-cyan" style={{ width: `${pct}%` }} /></div>
          <div className="mt-2 text-[12px] text-muted">{pct}% booked or paid · of {money(budget.total)}</div>
        </StatTile>
      </div>

      <Panel title="By category" right={<span className="label pt-0.5">Estimates · edit any line</span>}>
        <div className="flex h-3 gap-1">
          {cats.map(([c, v]) => <span key={c} className="rounded-sm" style={{ flexGrow: v, background: CATEGORIES[c]?.color }} title={`${CATEGORIES[c]?.label}: ${money(v)}`} />)}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
          {cats.map(([c, v]) => (
            <span key={c} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CATEGORIES[c]?.color }} />{CATEGORIES[c]?.label}
              <span className="font-mono text-[11px] text-muted">{Math.round((v / budget.total) * 100)}%</span>
            </span>
          ))}
        </div>
      </Panel>

      <Panel pad="p-0" className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">
          <h2 className="panel-title">Line items</h2>
          <AddButton onClick={() => addItem('budget', { category: 'Experiences', label: 'New line', amount: 0, split: 'even', paidBy: null, status: 'estimate' }, 'Added a budget line')}>Add line</AddButton>
        </div>
        <BudgetTable />
      </Panel>

      <section className="glass flex flex-wrap items-center gap-x-4 gap-y-3 p-5">
        <Scale className="h-5 w-5 text-cyan" strokeWidth={1.6} />
        <Avatar who={debtor} size={28} />
        <span className="text-[16px]">{traveler(debtor).name} owes {traveler(creditor).name} <span className="font-mono">{money(settled ? 0 : amount)}</span></span>
        <span className="w-full text-[13px] text-muted sm:w-auto sm:min-w-0 sm:flex-1">
          {settled ? 'All square until someone pays for something.' : `From ${frontedBy(creditor)} item${frontedBy(creditor) === 1 ? '' : 's'} ${traveler(creditor).name} paid`}
        </span>
        <button className="btn-outline" disabled={settled} onClick={markSettled}>Mark settled</button>
      </section>
      <label className="flex items-center gap-2 font-mono text-[11px] text-muted">
        ¥ per $1
        <input type="number" value={state.settings.fx} onChange={e => set('settings.fx', Number(e.target.value) || 150)} className="input w-20 py-1.5 font-mono" />
        <span>· used when you switch to ¥</span>
      </label>
    </div>
  )
}
