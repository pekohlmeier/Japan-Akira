import { useMemo } from 'react'

// Rain behind the content and a scanline/grain/vignette pass over everything.
// Both are decorative, ignore the pointer, and switch off for reduced motion and print.
export function Atmosphere() {
  return (
    <>
      <div aria-hidden className="atmo pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="rain rain-far" />
        <div className="rain rain-near" />
      </div>
      <div aria-hidden className="scanlines pointer-events-none fixed inset-0 z-[70]" />
    </>
  )
}

// Small seeded PRNG, so the skyline is the same on every render and every visit.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const W = 1200, H = 260

function layer(seed, { minH, maxH, minW, maxW, lit, skip }) {
  const r = rng(seed)
  const blocks = [], windows = []
  for (let x = -10; x < W;) {
    const w = minW + r() * (maxW - minW)
    const h = minH + r() * (maxH - minH)
    if (!skip || x + w < skip[0] || x > skip[1]) {
      blocks.push({ x, w, h, spire: r() > 0.86 })
      for (let y = H - h + 8; y < H - 6; y += 7) {
        for (let wx = x + 3; wx < x + w - 4; wx += 6) {
          if (r() < lit) windows.push({ x: wx, y, cyan: r() > 0.82 })
        }
      }
    }
    x += w + r() * 3
  }
  return { blocks, windows }
}

// A stepped megastructure on the right of the skyline.
function ziggurat(cx, base, height, steps) {
  const pts = [], bands = []
  for (let i = 0; i <= steps; i++) {
    const half = base / 2 - (i * base) / (2 * steps + 2)
    const y = H - (i * height) / steps
    pts.push([cx - half, y])
    if (i < steps) pts.push([cx - half, y - height / steps])
    if (i > 0 && i < steps) bands.push({ x1: cx - half, x2: cx + half, y })
  }
  const left = pts.map(([x, y]) => `${x},${y}`)
  const right = [...pts].reverse().map(([x, y]) => `${2 * cx - x},${y}`)
  return { points: [...left, ...right].join(' '), bands }
}

export function Skyline({ className = '' }) {
  const { far, near, zig } = useMemo(() => ({
    far: layer(40, { minH: 70, maxH: 205, minW: 18, maxW: 54, lit: 0.05, skip: [790, 1050] }),
    near: layer(24, { minH: 26, maxH: 120, minW: 26, maxW: 70, lit: 0.09 }),
    zig: ziggurat(920, 300, 215, 7),
  }), [])
  const win = 'rgb(var(--sky-win))'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id="j40-smog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgb(var(--amber))" stopOpacity="0" />
          <stop offset="1" stopColor="rgb(var(--amber))" stopOpacity=".22" />
        </linearGradient>
      </defs>
      <g fill="rgb(var(--sky-far))">
        {far.blocks.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={H - b.h} width={b.w} height={b.h} />
            {b.spire && <rect x={b.x + b.w / 2 - 1} y={H - b.h - 24} width="2" height="24" />}
          </g>
        ))}
      </g>
      <g fill={win} opacity=".55">{far.windows.map((w, i) => <rect key={i} x={w.x} y={w.y} width="2" height="3" fill={w.cyan ? 'rgb(var(--cyan))' : undefined} />)}</g>

      <polygon points={zig.points} fill="rgb(var(--sky-far))" />
      <g stroke="rgb(var(--amber))" strokeWidth="1.2" opacity=".55" className="route-glow" style={{ color: 'rgb(var(--amber))' }}>
        {zig.bands.map((b, i) => <line key={i} x1={b.x1 + 6} x2={b.x2 - 6} y1={b.y + 3} y2={b.y + 3} strokeDasharray="3 5" />)}
      </g>

      <rect y={H * 0.45} width={W} height={H * 0.55} fill="url(#j40-smog)" />

      <g fill="rgb(var(--sky-near))">
        {near.blocks.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={H - b.h} width={b.w} height={b.h} />
            {b.spire && <rect x={b.x + 4} y={H - b.h - 14} width="8" height="14" />}
          </g>
        ))}
      </g>
      <g fill={win} opacity=".8">{near.windows.map((w, i) => <rect key={i} x={w.x} y={w.y} width="2.5" height="3" fill={w.cyan ? 'rgb(var(--cyan))' : undefined} />)}</g>

      {/* Aircraft-warning lights, and a flying car drifting across. */}
      <circle cx="920" cy={H - 222} r="2.4" fill="rgb(var(--verm))" className="flicker" />
      <circle cx="312" cy={H - 212} r="1.8" fill="rgb(var(--verm))" className="flicker" />
      <g className="spinner">
        <rect x="0" y="54" width="34" height="1.2" fill="rgb(var(--cyan))" opacity=".35" />
        <circle cx="36" cy="54.6" r="2" fill="rgb(var(--cyan))" />
        <circle cx="30" cy="54.6" r="1.2" fill="rgb(var(--verm))" />
      </g>
    </svg>
  )
}

export function NeonSign({ children, className = '' }) {
  return (
    <div aria-hidden className={`sign flicker rounded-[3px] border border-verm/70 bg-bg/40 px-2 py-3 font-jp font-bold text-verm neon ${className}`}>
      {children}
    </div>
  )
}
