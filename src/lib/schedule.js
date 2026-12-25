// Date math + itinerary derivation. All dates are ISO 'YYYY-MM-DD' strings handled in UTC
// so that nothing shifts when viewed from San Diego vs. Tokyo.

// `color` resolves through the theme tokens, so it switches with day/night mode.
export const CITIES = {
  sandiego:    { name: 'San Diego',        jp: 'SAN',    short: 'SAN',  token: 'san',   color: 'rgb(var(--san))' },
  tokyo:       { name: 'Tokyo',            jp: '東京',   short: 'TYO',  token: 'tokyo', color: 'rgb(var(--tokyo))' },
  kawaguchiko: { name: 'Lake Kawaguchiko', jp: '河口湖', short: 'FUJI', token: 'fuji',  color: 'rgb(var(--fuji))' },
  kyoto:       { name: 'Kyoto',            jp: '京都',   short: 'KYO',  token: 'kyoto', color: 'rgb(var(--kyoto))' },
  osaka:       { name: 'Osaka',            jp: '大阪',   short: 'OSA',  token: 'osaka', color: 'rgb(var(--osaka))' },
}
export const cityRgba = (city, a) => `rgb(var(--${CITIES[city]?.token || 'san'}) / ${a})`

const DAY = 86_400_000
const toUTC = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
const fromUTC = ms => new Date(ms).toISOString().slice(0, 10)

export const addDays = (iso, n) => fromUTC(toUTC(iso) + n * DAY)
export const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY)

export function fmtDate(iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  if (!iso) return ''
  return new Date(toUTC(iso)).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
}
export const fmtShort = iso => fmtDate(iso, { month: 'short', day: 'numeric' })

// "Today" in Japan, used for live trip mode.
export function todayJST() {
  return new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
}
export function todayLocal() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Transit between bases: approximate, for planning. Prices are per person, verify before travel.
export const LEG_INFO = {
  'sandiego>tokyo': {
    mode: 'United via SFO · booked', duration: '~14h 20m door to gate',
    detail: 'UA2274 SAN 7:30 AM → SFO 9:15 AM, a 1h 05m connection, then UA875 SFO 10:20 AM → Haneda 2:50 PM the next day. Haneda is about 45 min from Shibuya.',
    cost: 'Paid · see Flights', icon: 'plane',
  },
  'tokyo>kyoto': {
    mode: 'Tokaido Shinkansen · Nozomi', duration: '2h 15m',
    detail: 'Tokyo or Shinagawa → Kyoto. Book on the smartEX app. Sit in seat E (or D in the Green Car) for the Mt Fuji view about 40 minutes out of Tokyo.',
    cost: '≈ ¥14,200 reserved · ≈ ¥19,400 Green Car', icon: 'train',
  },
  'tokyo>kawaguchiko': {
    mode: 'Fuji Excursion ltd. express or highway bus', duration: '~1h 50m',
    detail: 'The Fuji Excursion runs direct from Shinjuku (reserved seats only). Highway buses leave from Busta Shinjuku. Splurge option: a private car with driver.',
    cost: '≈ ¥4,000 train · ≈ ¥2,200 bus · ≈ ¥45,000+ private car', icon: 'train',
  },
  'kawaguchiko>kyoto': {
    mode: 'Car/bus to Mishima → Shinkansen Hikari', duration: '~4h total',
    detail: 'Taxi or bus from Kawaguchiko to Mishima Station (~1h 30m), then the Hikari to Kyoto (~2h 10m). Forward big bags ahead by takkyubin so you travel light.',
    cost: '≈ ¥12,000 + taxi/bus', icon: 'train',
  },
  'kyoto>osaka': {
    mode: 'JR Special Rapid', duration: '29 min',
    detail: 'Kyoto → Osaka (Umeda). If you are staying in Minami, the Keihan line from Gion-Shijo to Yodoyabashi runs about 50 minutes.',
    cost: '≈ ¥580', icon: 'train',
  },
  'osaka>tokyo': {
    mode: 'Tokaido Shinkansen · Nozomi', duration: '2h 30m',
    detail: 'Shin-Osaka → Tokyo. Fuji appears on the LEFT going east, so take seat A.',
    cost: '≈ ¥14,700 reserved · ≈ ¥20,000 Green Car', icon: 'train',
  },
  'tokyo>sandiego': {
    mode: 'United via SFO · booked', duration: '~17h gate to gate',
    detail: 'UA876 Haneda 6:25 PM → SFO 11:15 AM the same day. Clear US customs and re-check bags at SFO, then UA1561 4:35 PM → San Diego 6:19 PM.',
    cost: 'Paid · see Flights', icon: 'plane',
  },
}
export const legInfo = (from, to) =>
  LEG_INFO[`${from}>${to}`] || { mode: 'Transfer', duration: '—', detail: 'Plan this transfer.', cost: '—', icon: 'train' }

export function buildSchedule(trip) {
  const arrival = addDays(trip.departDate, 1) // westbound across the date line
  const totalNights = Math.max(0, diffDays(arrival, trip.returnDate))

  // Fuji ryokan option: take one night from the first Tokyo stay and spend it at Kawaguchiko.
  let stays = trip.stays.map(s => ({ ...s }))
  if (trip.fujiRyokan) {
    const i = stays.findIndex(s => s.city === 'tokyo')
    if (i >= 0 && stays[i].nights > 1) {
      stays[i].nights -= 1
      stays.splice(i + 1, 0, { id: 'fuji', city: 'kawaguchiko', nights: 1, label: 'Fuji-view ryokan' })
    }
  }

  let cursor = arrival
  stays = stays.map(s => {
    const checkIn = cursor
    const checkOut = addDays(cursor, s.nights)
    cursor = checkOut
    return { ...s, checkIn, checkOut }
  })
  const plannedNights = stays.reduce((n, s) => n + s.nights, 0)
  const mismatch = plannedNights - totalNights

  const stayOnNight = date => stays.find(s => s.checkIn <= date && date < s.checkOut)

  const days = []
  const span = diffDays(trip.departDate, trip.returnDate)
  for (let i = 0; i <= span; i++) {
    const date = addDays(trip.departDate, i)
    const tonight = stayOnNight(date)
    const lastNight = stayOnNight(addDays(date, -1))
    let kind = 'stay', from = null, to = null
    if (i === 0) { kind = 'depart'; from = 'sandiego'; to = stays[0]?.city || 'tokyo' }
    else if (date === trip.returnDate) { kind = 'return'; from = lastNight?.city || stays.at(-1)?.city || 'tokyo'; to = 'sandiego' }
    else if (i === 1) { kind = 'arrive'; from = 'sandiego'; to = tonight?.city }
    else if (lastNight && tonight && lastNight.id !== tonight.id && lastNight.city !== tonight.city) {
      kind = 'travel'; from = lastNight.city; to = tonight.city
    }
    days.push({
      index: i, date, kind, from, to,
      city: kind === 'depart' ? 'sandiego' : (tonight?.city || lastNight?.city || 'tokyo'),
      stayId: tonight?.id || null,
      isBirthday: date === trip.birthday,
    })
  }

  const legs = []
  legs.push({ from: 'sandiego', to: stays[0]?.city || 'tokyo', date: trip.departDate })
  for (let i = 1; i < stays.length; i++) {
    if (stays[i].city !== stays[i - 1].city) legs.push({ from: stays[i - 1].city, to: stays[i].city, date: stays[i].checkIn })
  }
  legs.push({ from: stays.at(-1)?.city || 'tokyo', to: 'sandiego', date: trip.returnDate })

  const destinations = [...new Set(stays.map(s => s.city))]

  return { arrival, totalNights, plannedNights, mismatch, stays, days, legs, destinations }
}

export function stayNights(schedule, stayId) {
  return schedule.stays.find(s => s.id === stayId)?.nights || 0
}
