import { useEffect, useRef, useState } from 'react'
import { createRainGlass } from '../lib/rainGlass'

// The city behind the app: Shinjuku at night seen through a rainy window.
// Layers, back to front: the city (far), a drifting haze (mid), drops on the glass (near).
//  · Night on a desktop: the live WebGL scene, paused while the tab is hidden.
//  · Phones, tablets, reduced motion, or no WebGL2: pre-rendered stills of the same scene.
//  · Day: the same city as a static sodium-haze silhouette, no rain.
// Parallax follows the mouse, or the phone's tilt where the browser allows it without asking.

const BG = `${import.meta.env.BASE_URL}bg/`
// Framing of the photo. The stills in public/bg were baked with these too (desktop and phone).
export const FRAME = { desktop: { focus: [0.6, 0.4], zoom: 1.25 }, phone: { focus: [0.5, 0.5], zoom: 1.08 } }
const PHONE = '(max-width: 767px), (pointer: coarse)'
const REDUCED = '(prefers-reduced-motion: reduce)'

function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const change = () => setOn(mq.matches)
    mq.addEventListener('change', change)
    return () => mq.removeEventListener('change', change)
  }, [query])
  return on
}

const clamp = v => Math.max(-1, Math.min(1, v))

// Where the viewer is "looking from", -1..1 on each axis (y down).
function useParallaxTarget(enabled) {
  const target = useRef({ x: 0, y: 0 })
  useEffect(() => {
    target.current = { x: 0, y: 0 }
    if (!enabled) return
    const move = e => { if (e.pointerType === 'mouse') target.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 } }
    const tilt = e => { if (e.gamma != null) target.current = { x: clamp(e.gamma / 25), y: clamp((e.beta - 45) / 25) } }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('deviceorientation', tilt, { passive: true })
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('deviceorientation', tilt) }
  }, [enabled])
  return target
}

// For the still layers: ease toward the target and hand it to CSS, only while something is moving.
function useCssParallax(root, target, enabled) {
  useEffect(() => {
    const el = root.current
    if (!el) return
    if (!enabled) { el.style.removeProperty('--px'); el.style.removeProperty('--py'); return }
    let raf = 0
    const cur = { x: 0, y: 0 }
    const step = () => {
      const t = target.current
      cur.x += (t.x - cur.x) * 0.08
      cur.y += (t.y - cur.y) * 0.08
      el.style.setProperty('--px', cur.x.toFixed(4))
      el.style.setProperty('--py', cur.y.toFixed(4))
      raf = Math.abs(t.x - cur.x) + Math.abs(t.y - cur.y) > 0.002 ? requestAnimationFrame(step) : 0
    }
    const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(step) }
    window.addEventListener('pointermove', kick, { passive: true })
    window.addEventListener('deviceorientation', kick, { passive: true })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', kick); window.removeEventListener('deviceorientation', kick) }
  }, [root, target, enabled])
}

function Still({ layer, className }) {
  return (
    <picture className={className}>
      <source media="(max-width: 767px)" type="image/avif" srcSet={`${BG}glass-m-${layer}.avif`} />
      <source media="(max-width: 767px)" type="image/webp" srcSet={`${BG}glass-m-${layer}.webp`} />
      <source type="image/avif" srcSet={`${BG}glass-${layer}.avif`} />
      <img src={`${BG}glass-${layer}.webp`} alt="" decoding="async" draggable={false} />
    </picture>
  )
}

function LiveGlass({ target, onFail }) {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const canvas = ref.current
    let glass = null, raf = 0, last = 0, dead = false, shown = false, cleanup = () => {}
    const t0 = performance.now(), cur = { x: 0, y: 0 }
    const img = new Image()
    img.decoding = 'async'
    img.onerror = () => { if (img.src.endsWith('.avif')) img.src = `${BG}city.webp`; else if (!dead) onFail() }
    img.onload = () => {
      if (dead) return
      glass = createRainGlass(canvas, img, FRAME.desktop)
      if (!glass) return onFail()
      const size = () => glass.resize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 1.25, 2400 / window.innerWidth))
      const frame = now => {
        raf = requestAnimationFrame(frame)
        if (now - last < 32) return // ~30 fps is plenty for rain
        last = now
        const t = target.current
        cur.x += (t.x - cur.x) * 0.1
        cur.y += (t.y - cur.y) * 0.1
        glass.draw((now - t0) / 1000 + 40, cur.x, -cur.y)
        if (!shown) { shown = true; setOn(true) }
      }
      const start = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame) }
      const stop = () => { cancelAnimationFrame(raf); raf = 0 }
      const visibility = () => (document.hidden ? stop() : start())
      const lost = e => { e.preventDefault(); stop(); onFail() }
      size()
      window.addEventListener('resize', size)
      document.addEventListener('visibilitychange', visibility)
      canvas.addEventListener('webglcontextlost', lost)
      start()
      cleanup = () => { stop(); window.removeEventListener('resize', size); document.removeEventListener('visibilitychange', visibility); canvas.removeEventListener('webglcontextlost', lost) }
    }
    img.src = `${BG}city.avif`
    return () => { dead = true; cleanup(); glass?.destroy() }
  }, [target, onFail])
  return <canvas ref={ref} className={`city-live ${on ? 'is-on' : ''}`} />
}

export function Atmosphere({ mode }) {
  const night = mode !== 'day'
  const phone = useMedia(PHONE)
  const reduced = useMedia(REDUCED)
  const [glFailed, setGlFailed] = useState(false)
  const fail = useRef(() => setGlFailed(true)).current
  const live = night && !phone && !reduced && !glFailed
  const root = useRef(null)
  const target = useParallaxTarget(!reduced)
  useCssParallax(root, target, !reduced && !live)
  return (
    <>
      <div ref={root} aria-hidden className={`atmo city ${night ? 'city-night' : 'city-day'} pointer-events-none fixed inset-0 -z-10 overflow-hidden`}>
        <Still layer="far" className="city-far" />
        <div className="city-haze" />
        {night && !live && <Still layer="drops" className="city-drops" />}
        {live && <LiveGlass target={target} onFail={fail} />}
        <div className="city-shade" />
      </div>
      <div aria-hidden className="scanlines pointer-events-none fixed inset-0 z-[70]" />
    </>
  )
}

export function NeonSign({ children, className = '' }) {
  return (
    <div aria-hidden className={`sign flicker rounded-[3px] border border-verm/70 bg-bg/40 px-2 py-3 font-jp font-bold text-verm neon ${className}`}>
      {children}
    </div>
  )
}
