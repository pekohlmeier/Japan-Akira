import { Plane, TrainFront, Mountain, MapPin } from 'lucide-react'
import { CITIES, fmtShort } from '../lib/schedule'

const dir = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(a)}&destination=${encodeURIComponent(b)}&travelmode=transit`
const STN = { tokyo: 'Tokyo Station', kyoto: 'Kyoto Station', osaka: 'Shin-Osaka Station', kawaguchiko: 'Kawaguchiko Station', sandiego: 'San Diego International Airport' }

// Inter-city legs (from the schedule) plus the local transfers your day trips need.
export function buildTransfers(schedule, state) {
  const advDate = id => { const a = state.adventures.find(x => x.id === id); return a?.day != null ? schedule.days[a.day]?.date : null }
  const out = []
  for (const l of schedule.legs) {
    const k = `${l.from}>${l.to}`
    if (l.from === 'sandiego') {
      out.push({ date: l.date, icon: Plane, title: 'SAN → SFO → HND', sub: `United UA2274 + UA875 · Booked · Lands ${fmtShort(schedule.arrival)}, 2:50 PM (crosses the date line)`, right: '~14 h 20 m · paid', map: dir('San Diego International Airport', 'Haneda Airport') })
      out.push({ date: schedule.arrival, icon: TrainFront, title: 'Haneda → Shibuya', sub: 'Keikyu to Shinagawa + JR Yamanote, or the Limousine Bus straight to Shibuya', right: '~45 min · ~¥700–1,400', map: dir('Haneda Airport', 'Shibuya Station') })
    } else if (l.to === 'sandiego') {
      out.push({ date: l.date, icon: Plane, title: 'Shibuya → HND → SFO → SAN', sub: 'Keikyu or Limousine Bus, then United UA876 6:25 PM + UA1561 · Leave by 3:30 PM', right: 'home 6:19 PM · paid', map: dir('Shibuya Station', 'Haneda Airport') })
    } else {
      const T = {
        'tokyo>kyoto': ['Tokaido Shinkansen, Nozomi · Right side (seat E) for Fuji', '2 h 15 m · ~¥14,200'],
        'osaka>tokyo': ['Tokaido Shinkansen, Nozomi · Left side (seat A) for Fuji heading east', '~2 h 30 m · ~¥14,700'],
        'kyoto>osaka': ['JR Special Rapid · No reservation needed', '~30 min · ~¥580'],
        'tokyo>kawaguchiko': ['Fuji Excursion or highway bus · Book seats early', '~2 h · ~¥2,200–4,000'],
        'kawaguchiko>kyoto': ['Taxi to Mishima, then Shinkansen Hikari · Forward big bags ahead', '~4 h · ~¥12,000+'],
      }[k] || ['Rail transfer', '—']
      out.push({ date: l.date, icon: l.to === 'kawaguchiko' ? Mountain : TrainFront, title: `${CITIES[l.from].name} → ${CITIES[l.to].name}`, sub: T[0], right: T[1], map: dir(STN[l.from], STN[l.to]) })
    }
  }
  const d1 = advDate('ad1'), d2 = advDate('ad2'), d3 = advDate('ad3'), d4 = advDate('ad4')
  if (d1) out.push({ date: d1, icon: TrainFront, title: 'Shinjuku → Takao', sub: 'Keio line + bus to Jinba · Leave by 07:10 for daylight on the ridge', right: '~90 min · ~¥1,000', map: dir('Shinjuku Station', 'Jimba Kogen Shita') })
  if (d2 && !state.trip.fujiRyokan) out.push({ date: d2, icon: Mountain, title: 'Tokyo → Kawaguchiko', sub: 'Highway bus or Fuji Excursion · Book the bus early on weekends', right: '~2 h · ~¥2,200–4,000', map: dir('Shinjuku Station', 'Kawaguchiko Station') })
  if (d3) out.push({ date: d3, icon: TrainFront, title: 'Demachiyanagi → Kurama', sub: 'Eizan line · Hike over the ridge to Kibune', right: '~30 min · ~¥470', map: dir('Demachiyanagi Station', 'Kurama Station') })
  if (d4) out.push({ date: d4, icon: Mountain, title: 'Rokko → Arima → Kobe', sub: 'Hankyu to Ashiyagawa, hike up · Arima to Kobe by bus or Kobe Electric', right: 'all day · ~¥3,000', map: dir('Ashiyagawa Station', 'Arima Onsen') })
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

export default function TransferTimeline({ items }) {
  return (
    <ol className="divide-y divide-line border-t border-line">
      {items.map((t, i) => (
        <li key={i} className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-4 gap-y-1 py-4 sm:grid-cols-[72px_40px_minmax(0,1fr)_auto]">
          <span className="col-span-2 font-mono text-[12px] text-muted sm:col-span-1 sm:pt-2.5">{fmtShort(t.date)}</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line-2 text-cyan"><t.icon className="h-4 w-4" strokeWidth={1.6} /></span>
          <div className="min-w-0">
            <div className="text-[15px] font-medium">{t.title}</div>
            <div className="mt-0.5 text-[13px] text-muted">{t.sub}</div>
          </div>
          <div className="col-start-2 flex flex-col gap-1 sm:col-start-auto sm:items-end">
            <span className="font-mono text-[12px]">{t.right}</span>
            <a href={t.map} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-cyan underline underline-offset-4 hover:no-underline">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.6} />Google Maps
            </a>
          </div>
        </li>
      ))}
    </ol>
  )
}
