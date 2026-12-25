import { useEffect, useRef, useState } from 'react'
import { Download, Upload, Sun, Moon, MoreHorizontal, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtDate } from '../lib/schedule'
import { Avatar } from './ui'

// ── Day / night mode ────────────────────────────────────────────────────────
const MODE_KEY = 'japan40:mode'
export function useMode() {
  const [mode, setMode] = useState(() => (document.documentElement.classList.contains('dark') ? 'night' : 'day'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', mode === 'night')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'night' ? '#04060B' : '#ECCFAA')
    try { localStorage.setItem(MODE_KEY, mode) } catch { /* private mode */ }
  }, [mode])
  return [mode, () => setMode(m => (m === 'night' ? 'day' : 'night'))]
}

// ── Global controls ─────────────────────────────────────────────────────────
export function EditingAs({ showLabel = true }) {
  const { state, set, me } = useStore()
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Editing as">
      {showLabel && <span className="label mr-2 hidden xl:inline">Editing as {me?.name}</span>}
      {state.travelers.map(t => {
        const on = state.settings.me === t.id
        return (
          <button key={t.id} onClick={() => set('settings.me', t.id)} aria-pressed={on} title={`Edit as ${t.name}`}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-opacity duration-base ${on ? '' : 'opacity-60 hover:opacity-100'}`}>
            <Avatar who={t.id} size={on ? 34 : 30} selected={on} />
          </button>
        )
      })}
    </div>
  )
}

export function CurrencyToggle({ wide }) {
  const { state, set } = useStore()
  const cur = state.settings.currency
  return (
    <div className={`flex h-11 items-center rounded-chip border border-line-2 p-1 ${wide ? 'w-full' : ''}`} role="group" aria-label="Currency">
      {[['USD', 'USD'], ['JPY', '¥ JPY']].map(([k, label]) => (
        <button key={k} onClick={() => set('settings.currency', k)} aria-pressed={cur === k}
          className={`h-full rounded-chip px-3.5 font-mono text-[12px] transition-colors duration-base ${wide ? 'flex-1' : ''} ${cur === k ? 'bg-ink text-bg' : 'text-muted hover:text-ink'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function ModeToggle({ mode, onToggle }) {
  const night = mode === 'night'
  return (
    <button onClick={onToggle} aria-label={night ? 'Switch to day mode' : 'Switch to night mode'} title={night ? 'Dust (day)' : 'Neon rain (night)'}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-2 text-ink transition-colors duration-base hover:bg-raised">
      {night ? <Sun className="h-[17px] w-[17px]" strokeWidth={1.6} /> : <Moon className="h-[17px] w-[17px]" strokeWidth={1.6} />}
    </button>
  )
}

export function BackupButtons({ compact, long }) {
  const { state, replaceAll } = useStore()
  const fileRef = useRef(null)
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bullet-train-blues-plan-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const importJson = e => {
    const file = e.target.files?.[0]
    if (!file) return
    file.text().then(txt => {
      try {
        const next = JSON.parse(txt)
        if (!next.trip || !next.travelers) throw new Error("That file isn't a plan from this app.")
        if (confirm("Replace this browser's plan with the imported file?")) replaceAll(next, `Imported a plan file (${file.name})`)
      } catch (err) { alert(err.message) }
    })
    e.target.value = ''
  }
  const suffix = long ? ' plan' : ''
  return (
    <div className={`grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
      <button onClick={exportJson} className="btn-outline" title="Export plan"><Download className="h-4 w-4 shrink-0" strokeWidth={1.6} />{!compact && `Export${suffix}`}</button>
      <button onClick={() => fileRef.current?.click()} className="btn-outline" title="Import plan"><Upload className="h-4 w-4 shrink-0" strokeWidth={1.6} />{!compact && `Import${suffix}`}</button>
      <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importJson} />
    </div>
  )
}

// ── Brand ───────────────────────────────────────────────────────────────────
// "Bullet Train Blues: The Midnight Kanji Haul" → main title, subtitle, and the word that glows
// (the one with a digit, like "40", or else the main title's last word).
export function splitTitle(title = '') {
  const [main, ...rest] = title.split(/:\s*/)
  const words = main.trim().split(/\s+/)
  const digit = words.findIndex(w => /\d/.test(w))
  return { words, sub: rest.join(': '), hot: digit >= 0 ? digit : words.length - 1 }
}
export const TITLE_KANJI = '新幹線ブルース'

export function Wordmark({ size = 'md' }) {
  const { state } = useStore()
  const big = size === 'md'
  const { words, sub, hot } = splitTitle(state.trip.title)
  const lead = words.filter((_, i) => i !== hot).join(' ')
  return (
    <div className="min-w-0 leading-none">
      <div className={`font-display font-wide font-light uppercase tracking-[0.14em] ${big ? 'text-[13px]' : 'text-[12px]'}`}>{lead}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className={`neon flicker font-display font-wide font-semibold uppercase tracking-[0.1em] text-cyan ${big ? 'text-[22px]' : 'text-[18px]'}`}>{words[hot]}</span>
        <span className="neon-soft whitespace-nowrap font-jp text-[11px] text-verm">新幹線</span>
      </div>
      {big && sub && <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{sub}</div>}
    </div>
  )
}

function RailLogo() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line-2">
      <span className="neon font-display font-wide text-[15px] font-semibold text-verm">40</span>
    </div>
  )
}

// ── Navigation ──────────────────────────────────────────────────────────────
export function Sidebar({ sections, active, go }) {
  const { state } = useStore()
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col border-r border-line bg-bg-2 sm:flex lg:w-[236px]">
      <div className="flex justify-center px-4 pb-7 pt-7 lg:block lg:px-6">
        <span className="lg:hidden"><RailLogo /></span>
        <div className="hidden lg:block">
          <Wordmark />
          <div className="caret mt-5 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            {fmtDate(state.trip.departDate, { month: 'short', day: '2-digit' })} — {fmtDate(state.trip.returnDate, { month: 'short', day: '2-digit' })} · {state.trip.returnDate.slice(0, 4)}
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 scrollbar-hide lg:px-4" aria-label="Sections">
        {sections.map(({ id, label, icon: Icon, n }) => {
          const on = active === id
          return (
            <button key={id} onClick={() => go(id)} aria-current={on ? 'page' : undefined} title={label}
              className={`relative flex min-h-[44px] w-full items-center justify-center gap-3 rounded-xl px-3 py-2 lg:pr-7 text-left text-[14px] transition-colors duration-base lg:justify-start ${on ? 'bg-raised text-ink' : 'text-ink/85 hover:bg-raised/60 hover:text-ink'}`}>
              <span className="hidden w-5 shrink-0 font-mono text-[10px] text-muted lg:inline">{n}</span>
              <Icon className="h-[17px] w-[17px] shrink-0 text-muted" strokeWidth={1.6} />
              <span className="hidden leading-snug lg:inline">{label}</span>
              {on && <>
                <span className="absolute inset-y-2 left-0 w-[2px] bg-verm dark:shadow-glow-verm" />
                <span className="absolute right-3 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-cyan dark:shadow-glow-cyan" />
              </>}
            </button>
          )
        })}
      </nav>
      <div className="p-3 lg:p-4">
        <div className="hidden rounded-card border border-line bg-bg p-4 lg:block">
          <div className="label">Sync · Export & import</div>
          <p className="mb-3 mt-2 text-[13px] leading-snug text-ink/80">Edit, export the plan file, send it. Loup imports it.</p>
          <BackupButtons />
        </div>
        <div className="lg:hidden"><BackupButtons compact /></div>
      </div>
    </aside>
  )
}

export function TopBar({ section, mode, onToggleMode }) {
  return (
    <header className={`hud-rule border-b border-line px-5 py-6 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-8 sm:py-7 lg:px-10 ${section.id === 'overview' ? 'hidden sm:flex' : ''}`}>
      <div className="min-w-0">
        <div className="neon-soft font-mono text-[11px] uppercase tracking-[0.18em] text-cyan">{section.n} · {section.eyebrow || section.label}</div>
        <h1 className="mt-2 flex flex-wrap items-baseline gap-x-3 font-display font-wide text-[26px] font-[250] leading-tight sm:text-display-md">
          {section.title}
          <span className="font-jp text-[18px] font-medium text-muted sm:text-[20px]">{section.kanji}</span>
        </h1>
      </div>
      <div className="no-print hidden items-center gap-2 sm:flex">
        <EditingAs />
        <CurrencyToggle />
        <ModeToggle mode={mode} onToggle={onToggleMode} />
      </div>
    </header>
  )
}

// Phone header: wordmark, who's editing (tap to switch), mode.
export function MobileHeader({ mode, onToggleMode }) {
  const { state, set } = useStore()
  const others = state.travelers.filter(t => t.id !== state.settings.me)
  return (
    <div className="flex items-center justify-between px-5 pb-2 pt-[calc(env(safe-area-inset-top)+16px)] sm:hidden">
      <Wordmark size="sm" />
      <div className="flex items-center gap-1">
        <button onClick={() => others[0] && set('settings.me', others[0].id)} title={`Editing as ${state.travelers.find(t => t.id === state.settings.me)?.name}. Tap to switch.`}
          className="flex h-11 w-11 items-center justify-center rounded-full">
          <Avatar who={state.settings.me} size={30} />
        </button>
        <ModeToggle mode={mode} onToggle={onToggleMode} />
      </div>
    </div>
  )
}

export function MobileNav({ sections, primary, active, go, onMore }) {
  const items = primary.map(id => sections.find(s => s.id === id))
  const inMore = !primary.includes(active)
  const Item = ({ on, onClick, icon: Icon, label }) => (
    <button onClick={onClick} aria-current={on ? 'page' : undefined}
      className={`flex flex-col items-center justify-center gap-1 text-[11px] ${on ? 'text-ink' : 'text-muted'}`}>
      <Icon className="h-5 w-5" strokeWidth={1.6} />
      {label}
      <span className={`h-1 w-1 rounded-full ${on ? 'bg-cyan dark:shadow-glow-cyan' : 'bg-transparent'}`} />
    </button>
  )
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 grid h-[84px] grid-cols-5 border-t border-line bg-glass pb-[env(safe-area-inset-bottom)] backdrop-blur-glass sm:hidden">
      {items.map(s => <Item key={s.id} on={active === s.id} onClick={() => go(s.id)} icon={s.icon} label={s.short || s.label} />)}
      <Item on={inMore} onClick={onMore} icon={MoreHorizontal} label="More" />
    </nav>
  )
}

export function MoreSheet({ sections, active, go, onClose, mode, onToggleMode }) {
  const ref = useRef(null)
  const { me } = useStore()
  useEffect(() => {
    const el = ref.current
    const focusables = () => [...el.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])')].filter(n => !n.disabled)
    focusables()[0]?.focus()
    const onKey = e => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const f = focusables(); if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true" aria-label="All sections">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div ref={ref} className="screen-in absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-[24px] border-t border-line-2 bg-surface px-[18px] pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line-2" />
        <div className="mb-5 flex items-center justify-between">
          <div className="font-display font-wide text-[17px] font-semibold uppercase tracking-[0.16em]">All sections</div>
          <button onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full border border-line-2 hover:bg-raised"><X className="h-5 w-5" strokeWidth={1.6} /></button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {sections.map(({ id, label, icon: Icon, n }) => (
            <button key={id} onClick={() => go(id)} aria-current={active === id ? 'page' : undefined}
              className={`flex min-h-[84px] flex-col justify-between rounded-card border p-3 text-left text-[13px] leading-tight ${active === id ? 'border-cyan bg-cyan/10' : 'border-line'}`}>
              <span className="flex items-start justify-between">
                <Icon className="h-5 w-5 text-cyan" strokeWidth={1.6} />
                <span className="font-mono text-[10px] text-muted">{n}</span>
              </span>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 space-y-3 border-t border-line pt-5">
          <div className="flex items-center justify-between"><span className="label">Editing as {me?.name}</span><EditingAs showLabel={false} /></div>
          <div className="flex items-center gap-2"><CurrencyToggle wide /><ModeToggle mode={mode} onToggle={onToggleMode} /></div>
          <BackupButtons long />
        </div>
      </div>
    </div>
  )
}
