import { TrainFront, CreditCard, Luggage, Car, Smartphone, Plane } from 'lucide-react'
import { useStore } from '../lib/store'
import { MapLink, Panel } from '../components/ui'
import RouteMap from '../components/RouteMap'
import TransferTimeline, { buildTransfers } from '../components/TransferTimeline'

const TIPS = [
  { icon: CreditCard, title: 'Skip the JR Pass', body: 'The 7-day nationwide pass (¥50,000) costs more than your two long Shinkansen rides (about ¥29,000 reserved). Buy point-to-point on smartEX; Suica in Apple Wallet covers the rest.' },
  { icon: TrainFront, title: 'Green Car is worth it', body: 'About ¥5,000 more per ride for wide 2+2 seats, quiet and room for bags. Book together so you sit side by side.' },
  { icon: Luggage, title: 'Forward your luggage', body: 'Hotels send bags ahead by takkyubin for about ¥2,500 each, arriving next day. Ride the bullet train with a daypack.' },
  { icon: Car, title: 'Taxis', body: 'Use the GO app in Tokyo, Kyoto and Osaka. After 12 hours in the air, a pre-booked car from Narita is a fair birthday-week luxury.' },
  { icon: Smartphone, title: 'Navigation', body: 'Google Maps transit directions are excellent in Japan, down to platform numbers. Download offline maps for every base.' },
  { icon: Plane, title: 'Airports', body: "Narita → Tokyo Station is ~60 min by N'EX; Haneda → central Tokyo 20–30 min. Leave for Narita 3.5 h before departure." },
]
const PLACES = ['Shimokitazawa, Tokyo', 'Jimba Kogen Shita bus stop', 'Chureito Pagoda', 'Demachiyanagi Station', 'Kurama-dera', 'Ashiyagawa Station', 'Arima Onsen', 'Church of the Light Ibaraki', 'Narita Airport Terminal 2']

export default function Transport() {
  const { state, schedule } = useStore()
  return (
    <div className="space-y-5">
      <Panel title="Route map" pad="p-6" right={<span className="label hidden pt-0.5 md:inline">Solid = stays · Dashed = day trips & flights</span>}>
        <div className="-mx-2 overflow-x-auto px-2 scrollbar-hide">
          <RouteMap schedule={schedule} state={state} />
        </div>
      </Panel>

      <Panel title="Transfer timeline" pad="p-6" right={<span className="label hidden pt-0.5 md:inline">Fares approximate · check before travel</span>}>
        <TransferTimeline items={buildTransfers(schedule, state)} />
      </Panel>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TIPS.map(t => (
          <div key={t.title} className="glass p-5">
            <h3 className="flex items-center gap-2 font-medium"><t.icon className="h-4 w-4 text-cyan" strokeWidth={1.6} />{t.title}</h3>
            <p className="mt-2 text-[13px] text-muted">{t.body}</p>
          </div>
        ))}
      </div>

      <Panel title="Open in Google Maps">
        <div className="flex flex-wrap gap-x-5 gap-y-1">{PLACES.map(q => <MapLink key={q} q={q} label={q} />)}</div>
      </Panel>
    </div>
  )
}
