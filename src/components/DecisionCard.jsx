import { Check, RotateCcw, ThumbsUp, ThumbsDown, X, Plus } from 'lucide-react'
import { useStore, uid } from '../lib/store'
import { Avatar, Editable, IconBtn } from './ui'

export default function DecisionCard({ d, onVote, onDecide }) {
  const { state, updateItem, removeItem } = useStore()
  const me = state.settings.me
  const binary = d.options.length === 2 && d.options.some(o => o.id === 'yes') && d.options.some(o => o.id === 'no')
  const votes = state.travelers.map(t => d.votes?.[t.id])
  const agreed = votes.every(Boolean) && new Set(votes).size === 1
  const decidedOpt = d.options.find(o => o.id === d.decided)

  return (
    <article className={`glass flex flex-col p-5 ${d.decided ? 'opacity-80' : ''}`}>
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 font-medium leading-snug"><Editable value={d.question} label="question" onSave={v => updateItem('decisions', d.id, { question: v })} /></h3>
        {d.decided
          ? <span className="chip border-verm bg-verm font-semibold text-on-verm"><Check className="h-3 w-3" strokeWidth={2} />Decided</span>
          : agreed ? <span className="chip border-cyan text-cyan">Agreed</span> : <span className="chip border-amber text-amber">Open</span>}
      </div>
      {d.note && <p className="mt-1 text-[12px] text-muted">{d.note}</p>}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {state.travelers.map(t => {
          const v = d.options.find(o => o.id === d.votes?.[t.id])
          return <span key={t.id} className={`flex items-center gap-1.5 text-[12px] ${v ? '' : 'text-muted'}`}><Avatar who={t.id} size={20} />{v ? v.label : 'Not voted'}</span>
        })}
      </div>

      {d.decided ? (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-verm/50 bg-verm/10 px-3 py-2.5">
          <span className="font-medium">{decidedOpt?.label}</span>
          <button onClick={() => onDecide(null)} className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink">
            <RotateCcw className="h-3 w-3" strokeWidth={2} />Reopen
          </button>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {d.options.map(o => {
            const mine = d.votes?.[me] === o.id
            const voters = state.travelers.filter(t => d.votes?.[t.id] === o.id)
            const Icon = binary ? (o.id === 'yes' ? ThumbsUp : ThumbsDown) : null
            return (
              <li key={o.id} className={`flex items-center gap-2 rounded-xl border px-2 transition-colors duration-base ${mine ? 'border-cyan bg-cyan/10' : 'border-line'}`}>
                <button onClick={() => onVote(o.id)} aria-pressed={mine} aria-label={`Vote for ${o.label}`} title="Vote"
                  className="flex h-11 w-9 shrink-0 items-center justify-center">
                  {Icon ? <Icon className={`h-4 w-4 ${mine ? 'text-cyan' : 'text-muted'}`} strokeWidth={1.6} fill={mine ? 'currentColor' : 'none'} />
                    : <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${mine ? 'border-cyan bg-cyan' : 'border-line-2'}`}>{mine && <Check className="h-3 w-3 text-on-accent" strokeWidth={2.5} />}</span>}
                </button>
                <span className="min-w-0 flex-1 text-[13px]">
                  <Editable value={o.label} label="option" onSave={v => updateItem('decisions', d.id, { options: d.options.map(x => (x.id === o.id ? { ...x, label: v } : x)) })} />
                </span>
                <span className="flex">{voters.map((t, i) => <span key={t.id} className={i ? '-ml-1.5' : ''}><Avatar who={t.id} size={22} /></span>)}</span>
                <button onClick={() => onDecide(o.id)} className="rounded-lg px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted hover:text-cyan">Decide</button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-auto flex items-center justify-between pt-3">
        {!d.decided
          ? <button onClick={() => updateItem('decisions', d.id, { options: [...d.options, { id: uid(), label: 'New option' }] })} className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink"><Plus className="h-3 w-3" strokeWidth={2} />Option</button>
          : <span />}
        <IconBtn icon={X} label="Delete decision" onClick={() => removeItem('decisions', d.id, `Removed decision: ${d.question}`)} />
      </div>
    </article>
  )
}
