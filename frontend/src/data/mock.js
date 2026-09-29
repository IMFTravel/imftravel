// Sample data for the interface preview. Every name here is invented; real offers
// replace this once the partner APIs (Booking Demand API, car/loan/insurance partners)
// are connected. Same inputs always give the same results, so screens are reproducible.

function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const round = (v, step = 1) => Math.round(v / step) * step;

// ─── Hotels ──────────────────────────────────────────────────────────────────

export const PROPERTY_TYPES = ['hotel', 'apartment', 'villa', 'luxury', 'resort', 'guesthouse', 'bnb', 'hostel', 'holidayhome'];

const TYPE_INFO = {
  hotel:       { names: ['Hotel Central', 'Parkhotel', 'Hotel Panorama', 'Grand Hotel'], stars: [3, 4], base: 110, img: 'hotel' },
  apartment:   { names: ['Apartments Centro', 'Loft Residence', 'City Suites', 'Old Town Apartments'], stars: [0], base: 90, img: 'apartment' },
  villa:       { names: ['Villa Aurora', 'Villa Serena', 'Villa Mirador'], stars: [0], base: 320, img: 'villa' },
  luxury:      { names: ['The Royal', 'Palazzo Luxury Collection', 'Maison Étoile'], stars: [5], base: 390, img: 'luxury' },
  resort:      { names: ['Beach Resort & Spa', 'Bay Resort', 'Garden Resort'], stars: [4, 5], base: 210, img: 'resort' },
  guesthouse:  { names: ['Pension Sonnenhof', 'Gästehaus am Markt', 'Casa Lucia'], stars: [2, 3], base: 70, img: 'guesthouse' },
  bnb:         { names: ['B&B Casa Rosa', 'Bed & Breakfast Linden', 'B&B Il Giardino'], stars: [0], base: 80, img: 'guesthouse' },
  hostel:      { names: ['Nomad Hostel', 'Backpackers Base', 'Urban Hostel'], stars: [0], base: 32, img: 'hostel' },
  holidayhome: { names: ['Ferienhaus Seeblick', 'Chalet Bergwiese', 'Casa del Sol'], stars: [0], base: 180, img: 'villa' },
};
const AMENITIES = ['wifi', 'pool', 'breakfast', 'parking', 'spa', 'beach', 'ac', 'kitchen', 'gym', 'pets'];

const ROOMS = {
  hotel:       [['roomDouble', 1, 2], ['roomSuperior', 1.3, 2], ['roomFamily', 1.6, 4]],
  apartment:   [['roomStudio', 1, 2], ['roomApt1', 1.35, 4]],
  villa:       [['roomVilla3', 1, 6], ['roomVilla5', 1.5, 10]],
  luxury:      [['roomDeluxe', 1, 2], ['roomJuniorSuite', 1.55, 3], ['roomPresidential', 3.2, 4]],
  resort:      [['roomGarden', 1, 2], ['roomSeaView', 1.35, 3], ['roomBungalow', 1.8, 4]],
  guesthouse:  [['roomSingle', 0.7, 1], ['roomDouble', 1, 2]],
  bnb:         [['roomDouble', 1, 2], ['roomFamily', 1.4, 4]],
  hostel:      [['roomDorm', 1, 1], ['roomPrivate', 2.3, 2]],
  holidayhome: [['roomHouse', 1, 6]],
};

export function searchHotels({ city, checkIn, checkOut, guests, types }) {
  const rnd = seeded(`${city.toLowerCase()}|hotels`);
  const nights = Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / 864e5));
  const wanted = types.length ? types : PROPERTY_TYPES;
  const list = [];
  for (const type of PROPERTY_TYPES) {
    const info = TYPE_INFO[type];
    const count = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < count; i++) {
      const name = info.names[i % info.names.length];
      const perNight = round(info.base * (0.8 + rnd() * 0.6), 1);
      const amenities = AMENITIES.filter(() => rnd() < 0.45);
      if (type === 'luxury' || type === 'resort') amenities.push('spa', 'pool');
      if (type === 'apartment' || type === 'holidayhome') amenities.push('kitchen');
      const rooms = ROOMS[type]
        .filter(([, , cap]) => cap >= Math.min(guests, 4) || type === 'hostel')
        .map(([key, mult, cap], j) => {
          const night = round(perNight * mult, 1);
          return {
            id: `${type}-${i}-${j}`, key, capacity: cap,
            breakfast: rnd() < 0.5, freeCancel: rnd() < 0.6,
            perNight: night, total: night * nights * (type === 'hostel' ? guests : 1),
          };
        });
      if (!rooms.length) continue;
      list.push({
        id: `${city}-${type}-${i}`,
        // Which channel the offer comes from — offers of different suppliers are
        // never shown side by side, see SourceGroups in ui.jsx.
        source: type === 'villa' || type === 'holidayhome' || type === 'bnb' ? 'direct' : rnd() < 0.5 ? 'partnerA' : 'partnerB',
        type,
        name: type === 'villa' || type === 'holidayhome' || type === 'bnb' || type === 'guesthouse' ? name : `${name} ${city}`,
        stars: pick(rnd, info.stars),
        rating: round(7.6 + rnd() * 2.2, 0.1),
        reviews: 40 + Math.floor(rnd() * 2400),
        distanceKm: round(0.2 + rnd() * 6, 0.1),
        amenities: [...new Set(amenities)],
        freeCancel: rooms.some((r) => r.freeCancel),
        breakfast: rooms.some((r) => r.breakfast),
        images: [`/mock/${info.img}.jpg`, `/mock/${type === 'luxury' || type === 'resort' ? 'suite' : 'room'}.jpg`],
        from: Math.min(...rooms.map((r) => r.perNight)),
        fromTotal: Math.min(...rooms.map((r) => r.total)),
        rooms,
        nights,
      });
    }
  }
  return list.filter((h) => wanted.includes(h.type));
}

// ─── Cars ────────────────────────────────────────────────────────────────────

export const CAR_CLASSES = ['mini', 'compact', 'midsize', 'suv', 'premium', 'van', 'convertible'];
const CAR_MODELS = {
  mini: ['Fiat 500', 'Toyota Aygo'], compact: ['VW Golf', 'Opel Astra'], midsize: ['Skoda Octavia', 'Toyota Corolla'],
  suv: ['VW Tiguan', 'Nissan Qashqai'], premium: ['BMW 5er', 'Mercedes E-Klasse'], van: ['VW Multivan', 'Ford Tourneo'],
  convertible: ['Mini Cabrio', 'BMW 4er Cabrio'],
};
const CAR_BASE = { mini: 24, compact: 32, midsize: 41, suv: 58, premium: 89, van: 79, convertible: 72 };
const SUPPLIERS = ['CityCars', 'EuroDrive', 'AutoMobil Plus', 'SunRent'];

export const MOTO_CLASSES = ['scooter', 'naked', 'tourer', 'enduro', 'cruiser', 'sport'];
const MOTO_MODELS = {
  scooter: [['Vespa GTS 300', 'A2'], ['Honda Forza 350', 'A2']], naked: [['Yamaha MT-07', 'A2'], ['Kawasaki Z900', 'A']],
  tourer: [['BMW R 1300 RT', 'A'], ['Honda NT1100', 'A']], enduro: [['BMW R 1300 GS', 'A'], ['KTM 890 Adventure', 'A']],
  cruiser: [['Harley-Davidson Street Bob', 'A'], ['Indian Scout', 'A']], sport: [['Ducati Panigale V2', 'A'], ['Yamaha R7', 'A2']],
};
const MOTO_BASE = { scooter: 39, naked: 79, tourer: 129, enduro: 119, cruiser: 139, sport: 149 };
const MOTO_SUPPLIERS = ['MotoRent Europa', 'Bike & Ride', 'Two Wheels Tours'];

export function searchMotorbikes({ place, returnPlace, from, to, classes }) {
  const rnd = seeded(`${place.toLowerCase()}|moto`);
  const days = Math.max(1, Math.ceil((new Date(to) - new Date(from)) / 864e5));
  const oneWay = returnPlace && returnPlace.toLowerCase() !== place.toLowerCase() ? 79 : 0;
  const wanted = classes.length ? classes : MOTO_CLASSES;
  return MOTO_CLASSES.flatMap((cls) => MOTO_MODELS[cls].map(([model, licence], i) => {
    const perDay = round(MOTO_BASE[cls] * (0.85 + rnd() * 0.35), 1);
    return {
      id: `m-${cls}-${i}`, moto: true, cls, model, licence, supplier: pick(rnd, MOTO_SUPPLIERS),
      source: 'partnerA',
      helmet: rnd() < 0.6, freeCancel: rnd() < 0.6, unlimitedKm: rnd() < 0.5,
      rating: round(8 + rnd() * 1.6, 0.1),
      image: '/mock/moto.jpg',
      perDay, oneWay, total: perDay * days + oneWay, days,
    };
  })).filter((m) => wanted.includes(m.cls));
}

export function searchCars({ place, returnPlace, from, to, classes }) {
  const rnd = seeded(`${place.toLowerCase()}|cars`);
  const days = Math.max(1, Math.ceil((new Date(to) - new Date(from)) / 864e5));
  // Dropping the car somewhere else costs a one-way fee.
  const oneWay = returnPlace && returnPlace.toLowerCase() !== place.toLowerCase() ? 59 : 0;
  const wanted = classes.length ? classes : CAR_CLASSES;
  return CAR_CLASSES.flatMap((cls) => CAR_MODELS[cls].map((model, i) => {
    const perDay = round(CAR_BASE[cls] * (0.85 + rnd() * 0.4), 1);
    return {
      oneWay,
      id: `${cls}-${i}`, cls, model, supplier: pick(rnd, SUPPLIERS),
      source: rnd() < 0.5 ? 'partnerA' : 'partnerB',
      seats: cls === 'van' ? 8 : cls === 'mini' || cls === 'convertible' ? 4 : 5,
      doors: cls === 'convertible' ? 2 : cls === 'mini' ? 3 : 5,
      automatic: cls === 'premium' || cls === 'suv' || rnd() < 0.4,
      freeCancel: rnd() < 0.7, unlimitedKm: rnd() < 0.6,
      rating: round(7.8 + rnd() * 1.8, 0.1),
      image: cls === 'suv' || cls === 'premium' || cls === 'van' ? '/mock/suv.jpg' : '/mock/car.jpg',
      perDay, total: perDay * days + oneWay, days,
    };
  })).filter((c) => wanted.includes(c.cls));
}

// ─── Loans ───────────────────────────────────────────────────────────────────

const BANKS = ['Nordbank Direkt', 'Rhein Kredit', 'Alpen Finanz', 'Hanse Privatbank', 'Main Direktbank'];

export function monthlyRate(amount, months, effPct) {
  const r = effPct / 100 / 12;
  return r === 0 ? amount / months : (amount * r) / (1 - (1 + r) ** -months);
}

// Two families: consumer loans (amount + term) and real-estate financing
// (price, own capital, fixed-rate period, repayment rate).
export const LOAN_KINDS = [
  { key: 'installment', group: 'consumer' },
  { key: 'car', group: 'consumer' },
  { key: 'debt', group: 'consumer' },
  { key: 'modernise', group: 'consumer' },
  { key: 'business', group: 'consumer' },
  { key: 'purchase', group: 'property' },
  { key: 'newBuild', group: 'property' },
  { key: 'followUp', group: 'property' },
  { key: 'forward', group: 'property' },
  { key: 'equityRelease', group: 'property' },
];
export const PROPERTY_KINDS = ['flat', 'house', 'multi', 'plot'];
export const FIXED_YEARS = [5, 10, 15, 20, 25];
const MORTGAGE_BANKS = ['Hanse Baufinanz', 'Alpen Hypothekenbank', 'Rhein Wohnbau Bank', 'Nordbank Immobilien', 'Main Bausparkasse'];

export function searchMortgages({ kind, price, equity, fixedYears, repayPct, use }) {
  const rnd = seeded(`${kind}|${fixedYears}|${use}|mortgage`);
  // Buying costs in Germany (transfer tax, notary, land register, agent) ~10% — financed unless own capital covers them.
  const extras = kind === 'purchase' || kind === 'newBuild' ? price * 0.1 : 0;
  const loan = Math.max(0, price + extras - equity);
  const ltv = loan / Math.max(1, price);
  return MORTGAGE_BANKS.map((bank, i) => {
    const rate = round(2.9 + fixedYears * 0.045 + Math.max(0, ltv - 0.8) * 1.4 + (use === 'rent' ? 0.12 : 0)
      + (kind === 'forward' ? 0.35 : 0) + rnd() * 0.55, 0.01);
    const monthly = (loan * (rate + repayPct) / 100) / 12;
    // Remaining debt after the fixed-rate period (annuity loan, monthly compounding).
    const r = rate / 100 / 12, n = fixedYears * 12;
    const rest = Math.max(0, loan * (1 + r) ** n - monthly * (((1 + r) ** n - 1) / r));
    return {
      id: `mort-${i}`, bank, rate, eff: round(rate + 0.06, 0.01), loan, extras, monthly, rest,
      specialRepayment: rnd() < 0.7, rateChange: rnd() < 0.6, fixedYears,
    };
  }).sort((a, b) => a.rate - b.rate);
}

export function searchLoans({ amount, months, purpose }) {
  const rnd = seeded(`${purpose}|${months}|loans`);
  return BANKS.map((bank, i) => {
    const eff = round(3.9 + rnd() * 5.5 + (months > 84 ? 0.6 : 0), 0.01);
    const monthly = monthlyRate(amount, months, eff);
    return {
      id: `loan-${i}`, bank, eff, nominal: round(eff - 0.12, 0.01),
      monthly, total: monthly * months, interest: monthly * months - amount,
      instantDecision: rnd() < 0.6, specialRepayment: rnd() < 0.7,
    };
  }).sort((a, b) => a.eff - b.eff);
}

// ─── Insurance ───────────────────────────────────────────────────────────────
// Product range modelled on a full-line German travel insurer (single covers,
// single-trip and annual packages, Germany-only, long stays, events, incoming guests).
// `ask` lists which form fields a product needs, so the form only shows those.
export const INSURANCE_PRODUCTS = [
  { key: 'cancel',        group: 'single',   base: 0.045, byPrice: true,  ask: ['tripCost', 'dates'], parts: ['cancel', 'rebook'] },
  { key: 'interruption',  group: 'single',   base: 0.03,  byPrice: true,  ask: ['tripCost', 'dates'], parts: ['interruption'] },
  { key: 'health',        group: 'single',   base: 1.4,                   ask: ['dates'],             parts: ['health', 'repatriation'] },
  { key: 'luggage',       group: 'single',   base: 2.1,                   ask: ['dates'],             parts: ['luggage'] },
  { key: 'accident',      group: 'single',   base: 1.1,                   ask: ['dates'],             parts: ['accident'] },
  { key: 'emergency',     group: 'single',   base: 0.9,                   ask: ['dates'],             parts: ['emergency'] },
  { key: 'carExcess',     group: 'single',   base: 1.3,                   ask: ['dates'],             parts: ['carExcess'] },
  { key: 'pandemic',      group: 'single',   base: 0.012, byPrice: true,  ask: ['tripCost', 'dates'], parts: ['pandemic'] },
  { key: 'gold',          group: 'package',  base: 0.055, byPrice: true,  ask: ['tripCost', 'dates'], parts: ['cancel', 'interruption', 'emergency', 'accident', 'luggage', 'autoAssist'] },
  { key: 'platinum',      group: 'package',  base: 0.075, byPrice: true,  ask: ['tripCost', 'dates'], parts: ['cancel', 'interruption', 'health', 'repatriation', 'emergency', 'accident', 'luggage', 'autoAssist'] },
  { key: 'annualGold',    group: 'annual',   base: 79,    annual: true,   ask: ['tripCost'],          parts: ['cancel', 'interruption', 'emergency', 'accident', 'luggage'] },
  { key: 'annualPlatinum',group: 'annual',   base: 119,   annual: true,   ask: ['tripCost'],          parts: ['cancel', 'interruption', 'health', 'repatriation', 'emergency', 'accident', 'luggage'] },
  { key: 'annualHealth',  group: 'annual',   base: 14,    annual: true,   ask: [],                    parts: ['health', 'repatriation'] },
  { key: 'germany',       group: 'germany',  base: 0.04,  byPrice: true,  ask: ['tripCost', 'dates'], parts: ['cancel', 'interruption', 'luggage'] },
  { key: 'longStay',      group: 'long',     base: 1.9,                   ask: ['dates'],             parts: ['health', 'repatriation', 'liability'] },
  { key: 'auPair',        group: 'long',     base: 1.2,                   ask: ['dates'],             parts: ['health', 'liability', 'accident'] },
  { key: 'students',      group: 'long',     base: 1.0,                   ask: ['dates'],             parts: ['health', 'liability', 'accident', 'luggage'] },
  { key: 'erasmus',       group: 'long',     base: 0.8,                   ask: ['dates'],             parts: ['health', 'liability', 'accident'] },
  { key: 'event',         group: 'event',    base: 0.035, byPrice: true,  ask: ['tripCost', 'eventDate'], parts: ['eventCancel'] },
  { key: 'seminar',       group: 'event',    base: 0.04,  byPrice: true,  ask: ['tripCost', 'eventDate'], parts: ['eventCancel'] },
  { key: 'ticket',        group: 'event',    base: 0.06,  byPrice: true,  ask: ['tripCost', 'eventDate'], parts: ['ticketCancel'] },
  { key: 'guests',        group: 'incoming', base: 1.5,                   ask: ['dates'],             parts: ['health', 'repatriation', 'liability'] },
  { key: 'visa',          group: 'incoming', base: 1.2,                   ask: ['dates'],             parts: ['health', 'repatriation'] },
  { key: 'youngTravel',   group: 'incoming', base: 0.9,                   ask: ['dates'],             parts: ['health', 'liability', 'accident'] },
  { key: 'groups',        group: 'incoming', base: 1.0,                   ask: ['dates'],             parts: ['health', 'repatriation', 'liability'] },
];
export const INSURANCE_GROUPS = ['single', 'package', 'annual', 'germany', 'long', 'event', 'incoming'];
export const INS_WHO = ['single', 'couple', 'family', 'group'];
export const INS_AGE = ['to40', 'to64', 'from65'];
export const INS_DEST = ['germany', 'europe', 'worldNoUsa', 'world'];
export const INS_PRICE = [500, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000, 15000];
export const INS_ADDONS = ['none', 'pandemic', 'camping', 'active'];

const INSURERS = ['Travel Secure', 'Horizont Versicherung', 'Globus Assekuranz'];

export function searchInsurance({ product, who, age, dest, tripCost, days, excess, addon }) {
  const p = INSURANCE_PRODUCTS.find((x) => x.key === product);
  const rnd = seeded(`${product}|${who}|${age}|${dest}|ins`);
  const people = { single: 1, couple: 2, family: 3.1, group: 6 }[who];
  const ageF = { to40: 1, to64: 1.35, from65: 2.1 }[age];
  const destF = { germany: 0.6, europe: 1, worldNoUsa: 1.5, world: 2.3 }[dest];
  const dayF = p.annual ? 1 : Math.max(1, days / 7) ** 0.8;
  let price = p.byPrice ? Math.max(19, tripCost * p.base) * (who === 'family' ? 1 : Math.sqrt(people))
    : p.annual ? p.base * Math.sqrt(people)
    : p.base * 7 * dayF * people;
  if (p.parts.includes('health')) price *= ageF * destF;
  if (addon !== 'none') price += { pandemic: 12, camping: 9, active: 11 }[addon];
  if (!excess) price *= 1.18;
  return INSURERS.map((insurer, i) => ({
    id: `${product}-${i}`, insurer, product,
    price: round(price * (0.85 + rnd() * 0.4), 0.01),
    parts: p.parts,
    excess: excess ? [50, 100, 150][Math.floor(rnd() * 3)] : 0,
    rating: round(7.9 + rnd() * 1.7, 0.1),
    recommended: i === 0,
  })).sort((a, b) => a.price - b.price);
}

// ─── VIP ─────────────────────────────────────────────────────────────────────
// Sample offers laid out the way specialist services present them (jet classes
// with range and hourly rate, yachts by type with weekly charter, staffed villas,
// chauffeur vehicle classes, concierge services). Names and prices are invented.
export const VIP_SERVICES = ['jet', 'yacht', 'villa', 'concierge', 'chauffeur'];

export const VIP_OFFERS = {
  jet: [
    { id: 'jet-light', cls: 'light', model: 'Cessna Citation CJ3+', seats: 7, rangeKm: 3700, price: 3900, unit: 'hour', image: '/mock/jet.jpg' },
    { id: 'jet-mid', cls: 'midsize', model: 'Hawker 800XP', seats: 8, rangeKm: 4700, price: 5400, unit: 'hour', image: '/mock/jet2.jpg' },
    { id: 'jet-super', cls: 'superMid', model: 'Bombardier Challenger 350', seats: 9, rangeKm: 5900, price: 7600, unit: 'hour', image: '/mock/jet.jpg' },
    { id: 'jet-heavy', cls: 'heavy', model: 'Bombardier Global 6000', seats: 13, rangeKm: 11100, price: 11800, unit: 'hour', image: '/mock/jet2.jpg' },
  ],
  yacht: [
    { id: 'y-motor', cls: 'motor', model: 'Motoryacht „Aurelia“ · 32 m', guests: 10, cabins: 5, crew: 6, price: 68000, unit: 'week', image: '/mock/yacht.jpg' },
    { id: 'y-sail', cls: 'sailing', model: 'Segelyacht „Levante“ · 24 m', guests: 8, cabins: 4, crew: 3, price: 29000, unit: 'week', image: '/mock/sailyacht.jpg' },
    { id: 'y-cat', cls: 'catamaran', model: 'Katamaran „Blue Lagoon“ · 18 m', guests: 10, cabins: 5, crew: 2, price: 21000, unit: 'week', image: '/mock/sailyacht.jpg' },
    { id: 'y-super', cls: 'superyacht', model: 'Superyacht „Solaris“ · 55 m', guests: 12, cabins: 6, crew: 14, price: 245000, unit: 'week', image: '/mock/yacht.jpg' },
  ],
  villa: [
    { id: 'v-1', cls: 'seaView', model: 'Villa Mirador · Ibiza', bedrooms: 6, guests: 12, staff: 'chef', price: 3900, unit: 'night', image: '/mock/villa2.jpg' },
    { id: 'v-2', cls: 'pool', model: 'Villa Serena · Mallorca', bedrooms: 5, guests: 10, staff: 'housekeeping', price: 2400, unit: 'night', image: '/mock/villa.jpg' },
    { id: 'v-3', cls: 'chalet', model: 'Chalet Alpenglühen · Kitzbühel', bedrooms: 7, guests: 14, staff: 'butler', price: 5200, unit: 'night', image: '/mock/villa2.jpg' },
    { id: 'v-4', cls: 'cottage', model: 'Cottage am See · Tegernsee', bedrooms: 4, guests: 8, staff: 'none', price: 1100, unit: 'night', image: '/mock/villa.jpg' },
  ],
  concierge: [
    { id: 'c-dining', cls: 'dining', price: 0, unit: 'request', image: '/mock/concierge.jpg' },
    { id: 'c-events', cls: 'events', price: 0, unit: 'request', image: '/mock/concierge.jpg' },
    { id: 'c-shopping', cls: 'shopping', price: 250, unit: 'hour', image: '/mock/concierge.jpg' },
    { id: 'c-security', cls: 'security', price: 690, unit: 'day', image: '/mock/limo.jpg' },
    { id: 'c-membership', cls: 'membership', price: 490, unit: 'month', image: '/mock/concierge.jpg' },
  ],
  chauffeur: [
    { id: 'ch-business', cls: 'business', model: 'Mercedes-Benz E-Klasse', seats: 3, price: 89, unit: 'hour', image: '/mock/limo.jpg' },
    { id: 'ch-first', cls: 'first', model: 'Mercedes-Benz S-Klasse', seats: 3, price: 129, unit: 'hour', image: '/mock/limo.jpg' },
    { id: 'ch-van', cls: 'van', model: 'Mercedes-Benz V-Klasse', seats: 7, price: 109, unit: 'hour', image: '/mock/limo.jpg' },
    { id: 'ch-maybach', cls: 'maybach', model: 'Mercedes-Maybach S 680', seats: 3, price: 290, unit: 'hour', image: '/mock/limo.jpg' },
  ],
};
