import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  LayoutDashboard, Plane, CalendarDays, MapPin, BedDouble, Mountain, Utensils,
  TrainFront, Wallet, Ticket, Users, ListChecks,
} from 'lucide-react'
import { Sidebar, TopBar, MobileHeader, MobileNav, MoreSheet, useMode } from './components/shell'
import { Atmosphere } from './components/Atmosphere'
import Overview from './sections/Overview'
import Flights from './sections/Flights'
import Itinerary from './sections/Itinerary'
import Neighborhoods from './sections/Neighborhoods'
import Stays from './sections/Stays'
import Adventure from './sections/Adventure'
import FoodCulture from './sections/FoodCulture'
import Transport from './sections/Transport'
import Budget from './sections/Budget'
import Reservations from './sections/Reservations'
import Companions from './sections/Companions'
import Prep from './sections/Prep'

export const SECTIONS = [
  { id: 'overview',      label: 'Overview',            title: 'Overview',            kanji: '概要',   icon: LayoutDashboard, el: Overview },
  { id: 'flights',       label: 'Flights',             title: 'Flights',             kanji: '航空',   icon: Plane,           el: Flights },
  { id: 'itinerary',     label: 'Itinerary',           title: 'Itinerary',           kanji: '旅程',   icon: CalendarDays,    el: Itinerary, eyebrow: 'Interactive itinerary' },
  { id: 'neighborhoods', label: 'Neighborhoods',       title: 'Neighborhoods',       kanji: '街',     icon: MapPin,          el: Neighborhoods },
  { id: 'stays',         label: 'Accommodations',      title: 'Accommodations',      kanji: '宿泊',   icon: BedDouble,       el: Stays, short: 'Stays' },
  { id: 'adventure',     label: 'Nature & Adventure',  title: 'Nature & Adventure',  kanji: '自然',   icon: Mountain,        el: Adventure },
  { id: 'food',          label: 'Food & Culture',      title: 'Food & Culture',      kanji: '食文化', icon: Utensils,        el: FoodCulture },
  { id: 'transport',     label: 'Maps & Transport',    title: 'Maps & Transport',    kanji: '交通',   icon: TrainFront,      el: Transport, eyebrow: 'Maps & transportation' },
  { id: 'budget',        label: 'Budget',              title: 'Budget',              kanji: '予算',   icon: Wallet,          el: Budget },
  { id: 'reservations',  label: 'Reservations',        title: 'Reservations',        kanji: '予約',   icon: Ticket,          el: Reservations },
  { id: 'companions',    label: 'Companions',          title: 'Travel Companions',   kanji: '仲間',   icon: Users,           el: Companions },
  { id: 'prep',          label: 'Preparation',         title: 'Travel Preparation',  kanji: '準備',   icon: ListChecks,      el: Prep },
].map((s, i) => ({ ...s, n: String(i + 1).padStart(2, '0') }))

const MOBILE_PRIMARY = ['overview', 'itinerary', 'reservations', 'budget']

const NavCtx = createContext(() => {})
export const useNav = () => useContext(NavCtx)

const readHash = () => {
  const id = window.location.hash.replace('#/', '').split('?')[0]
  return SECTIONS.some(s => s.id === id) ? id : 'overview'
}

export default function App() {
  const [tab, setTab] = useState(readHash)
  const [moreOpen, setMoreOpen] = useState(false)
  const [mode, toggleMode] = useMode()

  useEffect(() => {
    const onHash = () => { setTab(readHash()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback(id => { window.location.hash = `#/${id}`; setMoreOpen(false) }, [])
  const closeMore = useCallback(() => setMoreOpen(false), [])
  const section = SECTIONS.find(s => s.id === tab)
  const Current = section.el

  return (
    <NavCtx.Provider value={go}>
      <div className="min-h-screen sm:pl-[72px] lg:pl-[236px]">
        <Atmosphere mode={mode} />
        <Sidebar sections={SECTIONS} active={tab} go={go} />
        <main className="pb-32 sm:pb-14">
          <MobileHeader mode={mode} onToggleMode={toggleMode} />
          <TopBar section={section} mode={mode} onToggleMode={toggleMode} />
          <div key={tab} className="screen-in mx-auto max-w-[1360px] px-5 pt-4 sm:px-8 sm:pt-8 lg:px-10">
            <Current />
          </div>
        </main>
        <MobileNav sections={SECTIONS} primary={MOBILE_PRIMARY} active={tab} go={go} onMore={() => setMoreOpen(true)} />
        {moreOpen && <MoreSheet sections={SECTIONS} active={tab} go={go} onClose={closeMore} mode={mode} onToggleMode={toggleMode} />}
      </div>
    </NavCtx.Provider>
  )
}
