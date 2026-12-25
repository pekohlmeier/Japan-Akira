import { CITIES, fmtShort } from '../lib/schedule'

// Geographic transit map (west → east). Outbound rail runs westward on the main lane;
// eastward legs (the return to Tokyo, flights home) run on a parallel lane 22px below.
const MAIN = 210, RET = 232
const X = { kobe: 90, osaka: 260, kyoto: 430, kawaguchiko: 760, tokyo: 900, haneda: 985, sandiego: 1105 }
const UP = 122, LOW = 352
const up = s => s.toUpperCase()
const range = (a, b) => (a.slice(5, 7) === b.slice(5, 7) ? `${up(fmtShort(a))}–${+b.slice(8)}` : `${up(fmtShort(a))} – ${up(fmtShort(b))}`)

export default function RouteMap({ schedule, state }) {
  const fuji = state.trip.fujiRyokan
  const advDate = id => { const a = state.adventures.find(x => x.id === id); return a?.day != null ? schedule.days[a.day]?.date : null }
  const tag = (id, suffix) => { const d = advDate(id); return d ? `${up(fmtShort(d))}${suffix ? ' · ' + suffix : ''}` : suffix || '' }
  const stayDates = city => schedule.stays.filter(s => s.city === city).map(s => range(s.checkIn, s.checkOut)).join(' · ')
  const has = city => schedule.destinations.includes(city)
  const col = c => CITIES[c].color

  const legs = schedule.legs.map((l, i) => {
    const flight = l.from === 'sandiego' || l.to === 'sandiego'
    if (flight) {
      const y = l.from === 'sandiego' ? MAIN : RET
      const city = l.from === 'sandiego' ? l.to : l.from
      return <line key={i} x1={X.sandiego} x2={X[city] ?? X.tokyo} y1={y} y2={y} stroke="rgb(var(--muted))" strokeWidth="2" strokeDasharray="6 6" />
    }
    if (l.to === 'kawaguchiko') return <path key={i} d={`M${X[l.from]} ${RET} V${LOW} H${X.kawaguchiko}`} fill="none" stroke={col('kawaguchiko')} strokeWidth="4" style={{ color: col('kawaguchiko') }} className="route-glow" />
    if (l.from === 'kawaguchiko') return <path key={i} d={`M${X.kawaguchiko} ${LOW} H${X[l.to]} V${RET}`} fill="none" stroke={col(l.to)} strokeWidth="4" style={{ color: col(l.to) }} className="route-glow" />
    const west = X[l.to] < X[l.from]
    const y = west ? MAIN : RET
    return <line key={i} x1={X[l.from]} x2={X[l.to]} y1={y} y2={y} stroke={col(l.to)} strokeWidth={west ? 4 : 3} strokeLinecap="round" style={{ color: col(l.to) }} className="route-glow" />
  })

  const annotations = schedule.legs.flatMap((l, i) => {
    if (l.from === 'tokyo' && l.to === 'kyoto') return [<text key={i} x={(X.tokyo + X.kyoto) / 2 + 60} y={MAIN - 14} textAnchor="middle" fontSize="10" letterSpacing="1.5" fill="rgb(var(--muted))" fontFamily='"JetBrains Mono", monospace'>NOZOMI · 2H15 · {up(fmtShort(l.date))}</text>]
    if (l.from === 'osaka' && l.to === 'tokyo') return [<text key={i} x={(X.osaka + X.tokyo) / 2 + 80} y={RET + 22} textAnchor="middle" fontSize="10" letterSpacing="1.5" fill="rgb(var(--muted))" fontFamily='"JetBrains Mono", monospace'>RETURN · {up(fmtShort(l.date))}</text>]
    return []
  })

  const Label = ({ x, y, kanji, name, sub, color, anchor = 'middle' }) => (
    <g>
      {kanji && <text x={x} y={y} textAnchor={anchor} fontSize="22" fontWeight="700" fill={color} fontFamily='"Shippori Mincho", serif'>{kanji}</text>}
      <text x={x} y={y + 19} textAnchor={anchor} fontSize="13" fontWeight="500" fill="rgb(var(--text))" fontFamily="Inter">{name}</text>
      {sub && <text x={x} y={y + 36} textAnchor={anchor} fontSize="10" letterSpacing="1.5" fill="rgb(var(--muted))" fontFamily='"JetBrains Mono", monospace'>{sub}</text>}
    </g>
  )
  const Stop = ({ x, y, color, big }) => <circle cx={x} cy={y} r={big ? 9 : 6} fill="rgb(var(--surface))" stroke={color} strokeWidth={big ? 3.5 : 2.5} style={{ color }} className={big ? 'route-glow' : ''} />
  const Station = ({ city }) => (
    <rect x={X[city] - 11} y={MAIN - 11} width="22" height={RET - MAIN + 22} rx="11" fill="rgb(var(--surface))" stroke={col(city)} strokeWidth="3.5" style={{ color: col(city) }} className="route-glow" />
  )
  const dash = { fill: 'none', strokeWidth: 2, strokeDasharray: '8 6' }

  return (
    <svg viewBox="0 0 1140 440" className="w-full min-w-[900px]" role="img"
      aria-label={`Route map: ${schedule.legs.map(l => `${CITIES[l.from].name} to ${CITIES[l.to].name}`).join(', ')}. Day trips to Mt Takao, Kurama, Arima Onsen and Kobe.`}>
      <defs>
        <pattern id="j40grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="var(--line)" strokeWidth="1" /></pattern>
      </defs>
      <rect width="1140" height="440" fill="url(#j40grid)" opacity=".35" />

      {/* Day trips (dashed) */}
      {has('tokyo') && <>
        <path d={`M${X.tokyo} ${MAIN} V${UP} H${X.tokyo - 130}`} stroke={col('tokyo')} {...dash} />
        <Stop x={X.tokyo - 130} y={UP} color={col('tokyo')} />
        <Label x={X.tokyo - 130} y={UP - 52} kanji="高尾" name="Mt Takao" sub={tag('ad1', 'HIKE')} color={col('tokyo')} />
        {!fuji && <>
          <path d={`M${X.tokyo} ${RET} V${LOW} H${X.kawaguchiko}`} stroke={col('kawaguchiko')} {...dash} />
          <Stop x={X.kawaguchiko} y={LOW} color={col('kawaguchiko')} />
        </>}
      </>}
      {has('kyoto') && <>
        <path d={`M${X.kyoto} ${MAIN} V${UP}`} stroke={col('kyoto')} {...dash} />
        <Stop x={X.kyoto} y={UP} color={col('kyoto')} />
        <Label x={X.kyoto + 18} y={UP - 30} kanji="鞍馬" name="Kurama → Kibune" sub={tag('ad3', 'HIKE')} color={col('kyoto')} anchor="start" />
      </>}
      {has('osaka') && <>
        <path d={`M${X.osaka} ${MAIN} V${UP} H${X.kobe} V${MAIN}`} stroke={col('osaka')} {...dash} />
        <Stop x={X.osaka - 85} y={UP} color={col('osaka')} />
        <Label x={X.osaka - 85} y={UP - 52} kanji="有馬" name="Rokko · Arima Onsen" sub={tag('ad4', 'HIKE + SOAK')} color={col('osaka')} />
        <Stop x={X.kobe} y={MAIN} color={col('osaka')} />
        <Label x={X.kobe} y={MAIN + 52} kanji="神戸" name="Kobe" sub={tag('ad4', 'DINNER')} color={col('osaka')} />
      </>}

      {/* Rail + flights */}
      {legs}
      {annotations}

      {/* Haneda + San Diego (United via SFO) */}
      <Stop x={X.haneda} y={MAIN} color="rgb(var(--muted))" />
      <Label x={X.haneda} y={MAIN - 56} name="Haneda" sub="HND" color="rgb(var(--muted))" />
      <text x={(X.haneda + X.sandiego) / 2 + 4} y={RET + 20} textAnchor="middle" fontSize="10" letterSpacing="1.5" fill="rgb(var(--muted))" fontFamily='"JetBrains Mono", monospace'>UA · VIA SFO</text>
      <Stop x={X.sandiego} y={MAIN} color="rgb(var(--muted))" />
      <Label x={1132} y={MAIN - 58} anchor="end" name="San Diego" sub={`${up(fmtShort(state.trip.departDate))} · ${up(fmtShort(state.trip.returnDate))}`} color="rgb(var(--muted))" />

      {/* Stations */}
      {['osaka', 'kyoto', 'tokyo'].filter(has).map(c => <Station key={c} city={c} />)}
      {has('osaka') && <Label x={X.osaka} y={MAIN + 62} kanji={CITIES.osaka.jp} name="Osaka" sub={stayDates('osaka')} color={col('osaka')} />}
      {has('kyoto') && <Label x={X.kyoto} y={MAIN + 62} kanji={CITIES.kyoto.jp} name="Kyoto" sub={stayDates('kyoto')} color={col('kyoto')} />}
      {has('tokyo') && <Label x={X.tokyo + 22} y={MAIN + 62} kanji={CITIES.tokyo.jp} name="Tokyo" sub={stayDates('tokyo')} color={col('tokyo')} anchor="start" />}
      {(fuji || has('tokyo')) && <>
        {fuji && <Stop x={X.kawaguchiko} y={LOW} color={col('kawaguchiko')} big />}
        <Label x={X.kawaguchiko - 20} y={LOW - 8} kanji="河口湖" name="Kawaguchiko" sub={fuji ? stayDates('kawaguchiko') + ' · RYOKAN' : tag('ad2', 'FUJI')} color={col('kawaguchiko')} anchor="end" />
      </>}
    </svg>
  )
}
