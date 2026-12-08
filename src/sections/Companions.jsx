import { Download, Send, Upload, RotateCcw, Plus } from 'lucide-react'
import { useStore, uid } from '../lib/store'
import { Avatar, Editable, Intro, Panel, timeAgo } from '../components/ui'
import DecisionCard from '../components/DecisionCard'

export default function Companions() {
  const { state, set, updateItem, addItem, reset, traveler } = useStore()
  const me = state.settings.me

  const vote = (d, optId) => {
    const votes = { ...(d.votes || {}) }
    if (votes[me] === optId) delete votes[me]; else votes[me] = optId
    updateItem('decisions', d.id, { votes }, `Voted "${d.options.find(o => o.id === optId)?.label}" on: ${d.question}`)
  }
  const decide = (d, optId) => {
    updateItem('decisions', d.id, { decided: optId }, optId ? `Decided "${d.options.find(o => o.id === optId)?.label}": ${d.question}` : `Reopened: ${d.question}`)
    if (d.link === 'fujiRyokan' && optId) set('trip.fujiRyokan', optId === 'yes')
  }

  return (
    <div className="space-y-10">
      <Intro>Switch who's editing in the top bar, vote on open decisions, and see every change either of you makes.</Intro>

      <div className="grid gap-4 md:grid-cols-2">
        {state.travelers.map(t => {
          const upd = (patch, what) => set(['travelers'], state.travelers.map(x => (x.id === t.id ? { ...x, ...patch } : x)), what)
          const chips = (t.interests || '').split(/,|·/).map(s => s.trim()).filter(Boolean)
          const noAlcohol = /no alcohol|doesn.t drink/i.test(t.notes || '')
          return (
            <article key={t.id} className={`glass p-6 ${me === t.id ? 'border-line-2' : ''}`}>
              <div className="flex items-center gap-4">
                <Avatar who={t.id} size={64} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display font-wide text-[24px] font-light">
                    <Editable value={t.name} label="name" onSave={v => upd({ name: v, initials: v.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() }, `Renamed traveler to ${v}`)} />
                  </h2>
                  <div className="text-[13px] text-muted"><Editable value={t.tagline} label="tagline" onSave={v => upd({ tagline: v })} /></div>
                </div>
                {me === t.id ? <span className="chip border-cyan text-cyan">Editing</span>
                  : <button className="btn-outline" onClick={() => set('settings.me', t.id)}>Edit as {t.name}</button>}
              </div>
              <div className="mt-5 space-y-4">
                <div>
                  <div className="label mb-2">Interests</div>
                  <Editable value={t.interests} multiline label="interests" placeholder="Add interests, comma separated" onSave={v => upd({ interests: v })}
                    display={chips.length ? <span className="flex flex-wrap gap-1.5">{chips.map(c => <span key={c} className="chip border-line-2 text-ink">{c}</span>)}</span> : ''} />
                </div>
                <div>
                  <div className="label mb-2">Preferences</div>
                  {noAlcohol && <span className="chip mb-2 border-line-2 text-muted">Doesn't drink</span>}
                  <div className="text-[13px]"><Editable value={t.notes} multiline clamp label="preferences" onSave={v => upd({ notes: v })} /></div>
                </div>
                <div>
                  <div className="label mb-1">Owns</div>
                  <div className="text-[13px]"><Editable value={t.owns} label="responsibilities" onSave={v => upd({ owns: v })} /></div>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="panel-title">Decisions</h2>
          <button className="btn-outline" onClick={() => addItem('decisions', { question: 'New question?', options: [{ id: uid(), label: 'Option A' }, { id: uid(), label: 'Option B' }], votes: {}, decided: null, note: '' }, 'Added a decision')}>
            <Plus className="h-4 w-4" strokeWidth={1.6} />New decision
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {state.decisions.map(d => <DecisionCard key={d.id} d={d} onVote={o => vote(d, o)} onDecide={o => decide(d, o)} />)}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Activity">
          <ul className="max-h-[440px] space-y-3 overflow-y-auto pr-2">
            {state.changelog.map(c => (
              <li key={c.id} className="flex items-start gap-3">
                <Avatar who={c.who} size={24} />
                <span className="min-w-0 flex-1 text-[13px]"><span className="font-medium">{traveler(c.who)?.name}</span> <span className="text-muted">·</span> {c.text}</span>
                <span className="shrink-0 font-mono text-[11px] text-muted">{timeAgo(c.at)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Syncing the plan">
          <ol className="space-y-4">
            {[
              [Download, 'Export', 'Whoever made the latest changes exports the plan file.'],
              [Send, 'Send', 'Text, email or AirDrop the .json file.'],
              [Upload, 'Import', 'The other person imports it. The activity log shows who changed what.'],
            ].map(([Icon, t, body], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-bg-2 text-cyan"><Icon className="h-4 w-4" strokeWidth={1.6} /></span>
                <div><div className="font-mono text-[11px] uppercase tracking-[0.14em]">{String(i + 1).padStart(2, '0')} · {t}</div><p className="text-[13px] text-muted">{body}</p></div>
              </li>
            ))}
          </ol>
          <button onClick={() => confirm('Reset this browser to the original plan? Export first if you want a backup.') && reset()}
            className="btn-ghost mt-5 -ml-2 text-verm hover:text-verm"><RotateCcw className="h-4 w-4" strokeWidth={1.6} />Reset to original plan</button>
        </Panel>
      </div>
    </div>
  )
}
