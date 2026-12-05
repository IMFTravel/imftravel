const express = require('express');
const { recordOrder } = require('../lib/order-record');
const fetch = require('node-fetch');
const router = express.Router();

const DUFFEL_BASE = 'https://api.duffel.com';
const DUFFEL_VERSION = 'v2';

function duffelHeaders() {
  return {
    'Authorization': `Bearer ${process.env.DUFFEL_TOKEN}`,
    'Duffel-Version': DUFFEL_VERSION,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

// Duffel sometimes answers in plain text (e.g. 403 "feature not enabled"),
// so never call .json() blindly.
async function duffel(path, body) {
  const resp = await fetch(`${DUFFEL_BASE}${path}`, body
    ? { method: 'POST', headers: duffelHeaders(), body: JSON.stringify({ data: body }) }
    : { headers: duffelHeaders() });
  const text = await resp.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* plain-text error */ }
  if (!resp.ok) {
    const err = new Error(json?.errors?.[0]?.message || text.slice(0, 200) || `HTTP ${resp.status}`);
    err.status = resp.status;
    throw err;
  }
  return json?.data;
}

// Log the detail, return a fixed code — Duffel's wording must not reach users.
function fail(res, where, err) {
  console.error(`${where} error:`, err.message);
  res.status(502).json({ error: 'upstream_error' });
}

const IATA = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const clampAdults = (n) => Math.min(9, Math.max(1, parseInt(n, 10) || 1));

// Duffel only understands English place names. German and Russian spellings
// people actually type → the English name Duffel knows.
// ponytail: hand-kept list; swap for a geocoder if users hit gaps often.
const ALIASES = {
  ...require('../data/city-aliases'), // ~40 languages; the entries below win
  munchen: 'munich', muenchen: 'munich', koln: 'cologne', koeln: 'cologne',
  nurnberg: 'nuremberg', nuernberg: 'nuremberg', wien: 'vienna', genf: 'geneva',
  mailand: 'milan', rom: 'rome', venedig: 'venice', florenz: 'florence', neapel: 'naples',
  lissabon: 'lisbon', prag: 'prague', warschau: 'warsaw', moskau: 'moscow',
  kopenhagen: 'copenhagen', brussel: 'brussels', bruessel: 'brussels', athen: 'athens',
  nizza: 'nice', peking: 'beijing', kairo: 'cairo', kiew: 'kiev', tiflis: 'tbilisi',
  mallorca: 'palma', teneriffa: 'tenerife', kreta: 'heraklion', zypern: 'larnaca',
  москва: 'moscow', берлин: 'berlin', париж: 'paris', лондон: 'london', мюнхен: 'munich',
  штутгарт: 'stuttgart', франкфурт: 'frankfurt', гамбург: 'hamburg', дюссельдорф: 'dusseldorf',
  кёльн: 'cologne', кельн: 'cologne', дубай: 'dubai', стамбул: 'istanbul', анталья: 'antalya',
  рим: 'rome', милан: 'milan', барселона: 'barcelona', мадрид: 'madrid', лиссабон: 'lisbon',
  'нью-йорк': 'new york', вена: 'vienna', прага: 'prague', варшава: 'warsaw',
  амстердам: 'amsterdam', афины: 'athens', тбилиси: 'tbilisi', ереван: 'yerevan', баку: 'baku',
  алматы: 'almaty', астана: 'nur sultan', ташкент: 'tashkent', пальма: 'palma', майорка: 'palma',
  'тель-авив': 'tel aviv', 'санкт-петербург': 'st petersburg', питер: 'st petersburg', петербург: 'st petersburg', 'sankt petersburg': 'st petersburg', 'saint petersburg': 'st petersburg', хургада: 'hurghada',
  шарм: 'sharm el sheikh', бангкок: 'bangkok', пхукет: 'phuket', бали: 'denpasar',
};
// Keys and input go through the same folding: ü→u, ё→е, й→и.
const fold = (s) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const words = (s) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const FOLDED = Object.fromEntries(Object.entries(ALIASES).map(([k, v]) => [fold(k), v]));
const ALIAS_KEYS = Object.keys(FOLDED);

function toDuffelQuery(raw) {
  const q = fold(raw);
  if (FOLDED[q]) return FOLDED[q];
  // half-typed "Münch" → Munich
  if (q.length >= 4) {
    const k = ALIAS_KEYS.find((key) => key.startsWith(q));
    if (k) return FOLDED[k];
  }
  // Any other Cyrillic name: transliterate — Duffel knows Samara, Kazan, Sochi.
  if (/[а-яё]/i.test(raw)) return raw.trim().toLowerCase().replace(/[а-яё]/g, (c) => CYR[c] ?? c);
  return raw.trim();
}
const CYR = Object.fromEntries('а a б b в v г g д d е e ё e ж zh з z и i й y к k л l м m н n о o п p р r с s т t у u ф f х kh ц ts ч ch ш sh щ shch ъ _ ы y ь _ э e ю yu я ya'
  .split(' ').reduce((acc, x, i, arr) => (i % 2 ? acc : [...acc, [x, arr[i + 1] === '_' ? '' : arr[i + 1]]]), []));

// GET /api/search/airports?keyword=Berlin
router.get('/airports', async (req, res) => {
  const keyword = String(req.query.keyword || '');
  if (keyword.trim().length < 2 || keyword.length > 60) {
    return res.status(400).json({ error: 'bad_keyword' });
  }
  try {
    const query = toDuffelQuery(keyword);
    const data = await duffel(`/places/suggestions?query=${encodeURIComponent(query)}`);
    let found = (Array.isArray(data) ? data : []).filter((p) => p.iata_code);
    // Duffel pads the list with fuzzy junk (Munich → "Santa Barbara Municipal").
    // Keep places where every typed word starts a word of the name or city —
    // that still allows half-typed "Frank" → Frankfurt.
    const avg = (list, key) => {
      const vals = (list || []).map((a) => a[key]).filter(Number.isFinite);
      return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
    };
    const qWords = words(query);
    const code = keyword.trim().toUpperCase(); // a typed code (STR, BER) always counts
    const cityOf = (p) => p.city_name || p.city?.name || '';
    const hay = (p) => words(`${p.name} ${cityOf(p)}`);
    const relevant = found.filter((p) => p.iata_code === code || qWords.every((w) => hay(p).some((h) => h.startsWith(w))));
    if (relevant.length) found = relevant;
    // Order: typed code, the city, that city's airports, whole-word matches, same country
    // ("New York" → NYC, JFK, LGA; Moscow airports before Pullman-Moscow, Idaho).
    const top = found.find((p) => p.type === 'city');
    const rank = (p) => (p.iata_code === code) * 16
      + (p.type === 'city') * 8
      + (!!top && cityOf(p) === top.name) * 4
      + qWords.every((w) => hay(p).includes(w)) * 2
      + (p.iata_country_code === top?.iata_country_code);
    found.sort((a, b) => rank(b) - rank(a));
    const places = found
      .slice(0, 8)
      .map((p) => ({
        iataCode: p.iata_code,
        type: p.type, // 'city' | 'airport'
        name: p.name,
        cityName: p.city_name || p.city?.name || (p.type === 'city' ? p.name : ''),
        countryCode: p.iata_country_code,
        // Cities carry no coordinates of their own — take them from their airports,
        // so the globe can pin a place whichever entry the visitor picks.
        lat: p.latitude ?? avg(p.airports, 'latitude'),
        lon: p.longitude ?? avg(p.airports, 'longitude'),
      }));
    res.json({ data: places });
  } catch (err) { fail(res, 'airports', err); }
});

function transformOffer(offer) {
  return {
    id: offer.id,
    itineraries: (offer.slices || []).map((slice) => ({
      duration: slice.duration,
      segments: (slice.segments || []).map((seg) => ({
        departure: { iataCode: seg.origin?.iata_code, at: seg.departing_at },
        arrival: { iataCode: seg.destination?.iata_code, at: seg.arriving_at },
        carrierCode: seg.marketing_carrier?.iata_code,
        carrierName: seg.marketing_carrier?.name,
        flightNumber: seg.marketing_carrier_flight_number,
        // Who actually flies it. EU 2111/2005 says the passenger must be told before booking.
        operatingCode: seg.operating_carrier?.iata_code,
        operatingName: seg.operating_carrier?.name,
        aircraft: seg.aircraft?.name,
        duration: seg.duration,
      })),
    })),
    price: { grandTotal: offer.total_amount, currency: offer.total_currency },
    airline: offer.owner?.name,
    validatingAirlineCodes: [offer.owner?.iata_code],
    // Needed to book this exact offer later: Duffel wants its own passenger ids.
    passengers: (offer.passengers || []).map((p) => ({ id: p.id, type: p.type, age: p.age })),
    expiresAt: offer.expires_at,
  };
}

// POST /api/search/flights
// A trip is one or more legs (multi-city = each leg with its own date).
// Accepts { slices: [{origin, destination, departureDate}], adults, childAges } —
// or the old single-leg shape { origin, destination, departureDate, adults }.
const validDay = (d) => {
  const day = new Date(`${d}T00:00:00Z`);
  return DATE.test(d) && !isNaN(day) && day.toISOString().slice(0, 10) === d && day >= Date.now() - 2 * 864e5;
};

router.post('/flights', async (req, res) => {
  const b = req.body || {};
  const legs = Array.isArray(b.slices) ? b.slices : [{ origin: b.origin, destination: b.destination, departureDate: b.departureDate }];
  if (!legs.length || legs.length > 6) return res.status(400).json({ error: 'bad_request' });
  for (const l of legs) {
    if (!IATA.test(l?.origin) || !IATA.test(l?.destination)) return res.status(400).json({ error: 'bad_request' });
    if (l.origin === l.destination) return res.status(400).json({ error: 'same_place' });
    // Real calendar date, not in the past — no point spending a Duffel call on it.
    if (!validDay(l.departureDate)) return res.status(400).json({ error: 'bad_date' });
  }
  const childAges = (Array.isArray(b.childAges) ? b.childAges : []).slice(0, 8)
    .map((a) => Math.min(17, Math.max(0, parseInt(a, 10) || 0)));
  const passengers = [
    ...Array.from({ length: clampAdults(b.adults) }, () => ({ type: 'adult' })),
    ...childAges.map((age) => ({ age })), // Duffel prices children by age
  ];
  try {
    const offerRequest = await duffel('/air/offer_requests', {
      slices: legs.map((l) => ({ origin: l.origin, destination: l.destination, departure_date: l.departureDate })),
      passengers,
      cabin_class: 'economy',
    });
    const offers = await duffel(`/air/offers?offer_request_id=${offerRequest.id}&limit=10&sort=total_amount`);
    res.json({
      data: (Array.isArray(offers) ? offers : []).map(transformOffer),
      test: String(process.env.DUFFEL_TOKEN).startsWith('duffel_test_'), // sample data, say so
    });
  } catch (err) { fail(res, 'flights', err); }
});

// POST /api/search/order — book one of the offers we showed.
// The offer is fetched again first: prices and seats change between search and
// booking, and Duffel refuses a stale offer anyway. With the test token this
// creates a real Duffel test order (a booking reference, no money, no ticket);
// with a live token the same call issues the ticket.
const NAME = /^[\p{L}\p{M}' -]{1,40}$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+[1-9]\d{6,14}$/;              // E.164, Duffel rejects anything else

// POST /api/search/payment-intent — Duffel Payments: the guest's card is charged by
// Duffel (card details never touch our server), the money lands on our Duffel balance
// and the ticket is bought from it in the same checkout.
router.post('/payment-intent', async (req, res) => {
  const amount = String(req.body?.amount || '');
  const currency = String(req.body?.currency || 'EUR');
  if (!/^[0-9]{1,7}([.][0-9]{1,2})?$/.test(amount) || !/^[A-Z]{3}$/.test(currency)) {
    return res.status(400).json({ error: 'bad_request' });
  }
  try {
    // Duffel wants the cents spelled out: "66.5" is rejected, "66.50" is not.
    const intent = await duffel('/payments/payment_intents', { amount: Number(amount).toFixed(2), currency });
    res.json({ data: { id: intent.id, clientToken: intent.client_token } });
  } catch (err) { fail(res, 'payment-intent', err); }
});

router.post('/order', async (req, res) => {
  const b = req.body || {};
  const people = Array.isArray(b.passengers) ? b.passengers : [];
  if (!/^off_[A-Za-z0-9]+$/.test(String(b.offerId || ''))) return res.status(400).json({ error: 'bad_request' });
  if (!people.length || people.length > 9) return res.status(400).json({ error: 'bad_request' });
  if (!EMAIL.test(String(b.email || '')) || !PHONE.test(String(b.phone || ''))) {
    return res.status(400).json({ error: 'bad_contact' });
  }
  for (const p of people) {
    if (!/^pas_[A-Za-z0-9]+$/.test(String(p?.id || ''))) return res.status(400).json({ error: 'bad_request' });
    if (!NAME.test(String(p.givenName || '')) || !NAME.test(String(p.familyName || ''))) {
      return res.status(400).json({ error: 'bad_name' });
    }
    if (!validDay(p.bornOn) && !DATE.test(String(p.bornOn || ''))) return res.status(400).json({ error: 'bad_birthdate' });
    if (!['m', 'f'].includes(p.gender)) return res.status(400).json({ error: 'bad_request' });
  }
  try {
    const offer = await duffel(`/air/offers/${b.offerId}`);
    const ids = new Set((offer.passengers || []).map((p) => p.id));
    if (people.length !== ids.size || people.some((p) => !ids.has(p.id))) {
      return res.status(400).json({ error: 'passenger_mismatch' });
    }
    // The guest paid by card: confirm that payment first, so the money is on our
    // Duffel balance before the ticket is bought from it. No card, no booking.
    const intentId = String(b.paymentIntentId || '');
    if (/^pit_[A-Za-z0-9]+$/.test(intentId)) {
      const intent = await duffel(`/payments/payment_intents/${intentId}/actions/confirm`, {});
      if (intent.amount !== offer.total_amount || intent.currency !== offer.total_currency) {
        return res.status(409).json({ error: 'amount_changed' });
      }
    }
    const payment = { type: 'balance', currency: offer.total_currency, amount: offer.total_amount };
    const order = await duffel('/air/orders', {
      type: 'instant',
      selected_offers: [offer.id],
      payments: [payment],
      passengers: people.map((p) => ({
        id: p.id,
        title: p.gender === 'f' ? 'ms' : 'mr',
        gender: p.gender,
        given_name: p.givenName,
        family_name: p.familyName,
        born_on: p.bornOn,
        email: b.email,
        phone_number: b.phone,
      })),
    });
    const isTest = String(process.env.DUFFEL_TOKEN).startsWith('duffel_test_');
    // Confirmation to the traveller and a copy to us — awaited, but never fatal.
    await recordOrder({
      order, offer, people, lang: b.lang, isTest,
      contact: { email: b.email, phone: b.phone },
    });
    res.json({
      data: {
        id: order.id,
        bookingReference: order.booking_reference,
        total: order.total_amount,
        currency: order.total_currency,
        airline: order.owner?.name,
      },
      test: isTest,
    });
  } catch (err) {
    // An expired or already-booked offer is the visitor's problem to retry, not a server fault.
    if (err.status === 404 || err.status === 422) {
      console.error('order rejected:', err.message);
      return res.status(409).json({ error: 'offer_expired' });
    }
    fail(res, 'order', err);
  }
});

// Hotels and cars: Duffel Stays is not enabled on our account and Duffel has no
// cars, so the frontend sends people to the partner site with the search pre-filled.

module.exports = router;
module.exports.toDuffelQuery = toDuffelQuery;
