import { useEffect, useRef, useState } from 'react'
import {
  Heart, MapPin, ExternalLink, Pencil, Plus, Lightbulb, Bookmark, CalendarClock, Hourglass, Check, X, AlertTriangle, Star,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { CITIES, diffDays, todayLocal } from '../lib/schedule'

// ── Editable: inline click-to-edit ──────────────────────────────────────────
export function Editable({ value, onSave, type = 'text', multiline = false, placeholder = 'Add…', className = '', display, clamp = false, label }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value ?? '')
  const ref = useRef(null)
  useEffect(() => setDraft(value ?? ''), [value])
  useEffect(() => { if (editing) { ref.current?.focus(); ref.current?.select?.() } }, [editing])

  const commit = () => {
    setEditing(false)
    const next = type === 'number' ? (draft === '' ? 0 : Number(draft)) : draft
    if (next !== value) onSave(next)
  }
  const onKey = e => {
    if (e.key === 'Enter' && (!multiline || e.metaKey || e.ctrlKey)) { e.preventDefault(); commit() }
    if (e.key === 'Escape') { setDraft(value ?? ''); setEditing(false) }
  }

  if (editing) {
    const props = {
      ref, value: draft, 'aria-label': label || placeholder,
      onChange: e => setDraft(e.target.value), onBlur: commit, onKeyDown: onKey,
      className: 'w-full rounded-md border border-cyan bg-bg-2 px-2 py-1 text-inherit text-ink outline-none dark:shadow-glow-cyan',
    }
    return multiline ? <textarea rows={3} {...props} /> : <input type={type} {...props} />
  }
  const shown = display ?? value
  const empty = shown === '' || shown === null || shown === undefined
  return (
    <button type="button" onClick={() => setEditing(true)} aria-label={label ? `Edit ${label}` : undefined}
      className={`group relative -mx-1 max-w-full rounded-md px-1 text-left outline-1 outline-offset-0 transition-colors duration-base hover:outline-dashed hover:outline-line-2 ${className}`}>
      <span className={`${empty ? 'italic text-muted' : ''} ${clamp ? 'line-clamp-3' : ''}`}>{empty ? placeholder : shown}</span>
      <Pencil aria-hidden className="pointer-events-none absolute -right-3.5 top-1 h-3 w-3 text-muted opacity-0 transition-opacity group-hover:opacity-100" strokeWidth={2} />
    </button>
  )
}

// ── Status system (handoff §5) ──────────────────────────────────────────────
export const STATUSES = {
  idea:      { label: 'Idea',      icon: Lightbulb,     cls: 'border-dashed border-line-2 text-muted' },
  shortlist: { label: 'Shortlist', icon: Bookmark,      cls: 'border-line-2 text-ink' },
  'to-book': { label: 'To book',   icon: CalendarClock, cls: 'border-amber text-amber' },
  requested: { label: 'Requested', icon: Hourglass,     cls: 'border-amber bg-amber/15 text-amber' },
  confirmed: { label: 'Confirmed', icon: Check,         cls: 'border-verm bg-verm font-semibold text-on-verm shadow-glow-verm' },
  cancelled: { label: 'Cancelled', icon: X,             cls: 'border-line text-muted line-through' },
}

function useFlash(value) {
  const first = useRef(true)
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 650)
    return () => clearTimeout(t)
  }, [value])
  return flash
}

export function StatusPill({ status, confNo, onChange, options = Object.keys(STATUSES) }) {
  const s = STATUSES[status] || STATUSES.idea
  const flash = useFlash(status)
  const Icon = s.icon
  const body = (
    <>
      <Icon className="h-3 w-3" strokeWidth={2} />{s.label}
      {status === 'confirmed' && confNo && <span className="font-mono font-normal">· #{confNo}</span>}
    </>
  )
  if (!onChange) return <span className={`chip ${s.cls} ${flash ? 'animate-flash' : ''}`}>{body}</span>
  return (
    <label className={`chip relative cursor-pointer ${s.cls} ${flash ? 'animate-flash' : ''}`}>
      {body}
      <select value={status} onChange={e => onChange(e.target.value)} aria-label="Status" className="absolute inset-0 cursor-pointer opacity-0">
        {options.map(k => <option key={k} value={k}>{STATUSES[k].label}</option>)}
      </select>
    </label>
  )
}

export const isUrgent = (deadline, status) =>
  !!deadline && !['confirmed', 'cancelled'].includes(status) && diffDays(todayLocal(), deadline) <= 14

export function DueTag({ deadline }) {
  const d = diffDays(todayLocal(), deadline)
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-verm">
      <AlertTriangle className="h-3 w-3" strokeWidth={2} />{d < 0 ? `Overdue ${-d}d` : d === 0 ? 'Due today' : `Due in ${d} days`}
    </span>
  )
}

// ── Small controls ──────────────────────────────────────────────────────────
export function FavButton({ on, onToggle, label = 'Favorite' }) {
  return (
    <button onClick={onToggle} aria-pressed={on} aria-label={label} title={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-base active:scale-[.98] ${on ? 'bg-verm/10 text-verm' : 'text-muted hover:bg-raised hover:text-ink'}`}>
      <Heart className="h-4 w-4" strokeWidth={1.6} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}

export function StarButton({ on, onToggle, label = 'Top pick' }) {
  return (
    <button onClick={onToggle} aria-pressed={on} aria-label={label} title={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-base ${on ? 'text-amber' : 'text-muted hover:bg-raised hover:text-ink'}`}>
      <Star className="h-4 w-4" strokeWidth={1.6} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}

export function IconBtn({ icon: Icon, onClick, label, className = '', ...rest }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} {...rest}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-base hover:bg-raised hover:text-ink active:scale-[.98] ${className}`}>
      <Icon className="h-4 w-4" strokeWidth={1.6} />
    </button>
  )
}

export function AddButton({ onClick, children }) {
  return <button onClick={onClick} className="btn-outline border-dashed"><Plus className="h-4 w-4" strokeWidth={1.6} />{children}</button>
}

export function FilterChips({ value, onChange, options }) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-hide" role="group">
      {options.map(o => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={`h-8 shrink-0 rounded-chip border px-3 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors duration-base ${value === o.value ? 'border-cyan bg-cyan/10 text-cyan' : 'border-line-2 text-muted hover:text-ink'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ── Layout ──────────────────────────────────────────────────────────────────
export function Intro({ children, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      {children ? <p className="max-w-3xl text-[13px] text-muted">{children}</p> : <span />}
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, action, actionLabel = 'View all', right, children, className = '', icon: Icon, pad = 'p-[22px]' }) {
  return (
    <section className={`glass ${pad} ${className}`}>
      {(title || action || right) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <h2 className="panel-title flex items-center gap-2 whitespace-nowrap">{Icon && <Icon className="h-4 w-4 text-cyan" strokeWidth={1.6} />}{title}</h2>
          {right}
          {action && <button onClick={action} className="min-w-0 text-right text-[12px] text-cyan underline underline-offset-4 hover:no-underline">{actionLabel}</button>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Empty({ children, action }) {
  return (
    <div className="flex flex-col items-start gap-2 py-2 text-muted">
      <p>{children}</p>
      {action}
    </div>
  )
}

export function StatTile({ label, value, sub, children, accent = '', size = 'text-[28px] sm:text-[38px]' }) {
  return (
    <div className="glass flex flex-col p-5">
      <div className="label">{label}</div>
      <div className={`mt-2 whitespace-nowrap font-display font-wide ${size} font-light leading-none tabular ${accent}`}>{value ?? '—'}</div>
      {sub && <div className="mt-2 text-[12px] text-muted">{sub}</div>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

export function PhotoSlot({ src, caption, className = '', kanji }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <div className={`relative overflow-hidden bg-photo ${className}`}>
      {kanji && <span aria-hidden className="pointer-events-none absolute -right-2 -top-4 font-jp text-[96px] font-bold leading-none text-kanji">{kanji}</span>}
      {src && !failed && (
        <img src={src} alt="" loading="lazy" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-slow ${loaded ? 'opacity-100' : 'opacity-0'}`} />
      )}
      {caption && <span className="absolute bottom-2 left-3 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/70">{caption}</span>}
    </div>
  )
}

// ── Identity ────────────────────────────────────────────────────────────────
export function CityBadge({ city, size = 'sm' }) {
  const c = CITIES[city]
  if (!c) return null
  const cls = size === 'lg' ? 'h-8 px-3 text-[13px]' : 'h-6 px-2.5 text-[11px]'
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-chip border font-medium ${cls}`}
      style={{ borderColor: `rgb(var(--${c.token}) / .55)`, color: `rgb(var(--${c.token}))` }}>
      {city === 'sandiego' ? <span className="font-mono">SAN</span> : <span className="font-jp font-bold">{c.jp}</span>}
      {city !== 'sandiego' && c.name}
    </span>
  )
}

const AVATAR_TONE = { t1: 'bg-cyan text-on-accent', t2: 'bg-amber text-on-accent' }
export function Avatar({ who, size = 28, selected = false }) {
  const { traveler } = useStore()
  const t = who ? traveler(who) : null
  const style = { width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.38)) }
  if (!t) {
    return <span title="Both" style={style} className="inline-flex shrink-0 items-center justify-center rounded-full border border-line-2 font-mono text-muted">∞</span>
  }
  return (
    <span title={t.name} style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${AVATAR_TONE[t.id] || 'bg-raised text-ink'} ${selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-bg' : ''}`}>
      {t.initials || t.name.slice(0, 1)}
    </span>
  )
}
export function AvatarPair({ size = 24 }) {
  const { state } = useStore()
  return <span className="inline-flex items-center">{state.travelers.map((t, i) => <span key={t.id} className={i ? '-ml-1.5' : ''}><Avatar who={t.id} size={size} /></span>)}</span>
}

// ── Links ───────────────────────────────────────────────────────────────────
export const mapsUrl = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
export function MapLink({ q, label = 'Map' }) {
  return (
    <a href={mapsUrl(q)} target="_blank" rel="noreferrer" className="inline-flex min-h-[32px] items-center gap-1 text-[12px] font-medium text-cyan hover:underline">
      <MapPin className="h-3.5 w-3.5" strokeWidth={1.6} /> {label}
    </a>
  )
}
export function ExtLink({ href, children = 'Open' }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-[32px] items-center gap-1 text-[12px] font-medium text-cyan hover:underline">
      {children} <ExternalLink className="h-3 w-3" strokeWidth={2} />
    </a>
  )
}

// ── Money / time ────────────────────────────────────────────────────────────
export function useMoney() {
  const { state } = useStore()
  const { currency, fx } = state.settings
  // `exact` keeps the cents on a real charge (e.g. a paid ticket); totals stay rounded.
  return (usd, exact = false) => {
    const n = Number(usd) || 0
    if (currency === 'JPY') return '¥' + Math.round(n * fx).toLocaleString('en-US')
    if (exact && !Number.isInteger(n)) return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    return '$' + Math.round(n).toLocaleString('en-US')
  }
}

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export function useNow() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), reduceMotion() ? 60_000 : 1000)
    return () => clearInterval(id)
  }, [])
  return now
}
export function splitDuration(ms) {
  if (ms <= 0) return null
  return { d: Math.floor(ms / 86_400_000), h: Math.floor((ms % 86_400_000) / 3_600_000), m: Math.floor((ms % 3_600_000) / 60_000), s: Math.floor((ms % 60_000) / 1000) }
}
export function timeAgo(ts) {
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  const d = Math.floor(s / 86400)
  return d < 30 ? `${d}d ago` : new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ── Countdown ───────────────────────────────────────────────────────────────
export function Countdown({ target, label, tone = 'cyan', done, icon: Icon, sub, className = '' }) {
  const now = useNow()
  const t = splitDuration(target - now)
  const pad = n => String(n).padStart(2, '0')
  const verm = tone === 'verm'
  const tc = verm ? 'text-verm' : 'text-cyan'
  return (
    <div className={`glass p-5 ${verm ? 'border-verm/70 dark:shadow-glow-verm' : ''} ${className}`}>
      <div className={`flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] ${tc}`}>{Icon && <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />}{label}</div>
      {t ? (
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className="neon-soft font-display font-wide text-[56px] font-light leading-none tabular">{t.d}</span>
          <span className="text-[15px] text-muted">days</span>
          <span className={`neon font-mono text-[22px] tabular ${tc}`} aria-label={`${t.h} hours ${t.m} minutes`}>{pad(t.h)}:{pad(t.m)}:{pad(t.s)}</span>
        </div>
      ) : <div className="mt-3 font-display font-wide text-display-sm">{done}</div>}
      {sub && <div className="mt-3 text-[12px] text-ink/80">{sub}</div>}
    </div>
  )
}
