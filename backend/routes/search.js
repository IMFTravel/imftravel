const express = require('express');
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

async function duffelPost(path, body) {
  const resp = await fetch(`${DUFFEL_BASE}${path}`, {
    method: 'POST',
    headers: duffelHeaders(),
    body: JSON.stringify({ data: body }),
  });
  const json = await resp.json();
  if (!resp.ok) throw new Error(json.errors?.[0]?.message || `HTTP ${resp.status}`);
  return json.data;
}

async function duffelGet(path) {
  const resp = await fetch(`${DUFFEL_BASE}${path}`, { headers: duffelHeaders() });
  const json = await resp.json();
  if (!resp.ok) throw new Error(json.errors?.[0]?.message || `HTTP ${resp.status}`);
  return json.data;
}

function transformOffer(offer) {
  return {
    id: offer.id,
    itineraries: (offer.slices || []).map((slice) => ({
      segments: (slice.segments || []).map((seg) => ({
        departure: { iataCode: seg.origin?.iata_code, at: seg.departing_at },
        arrival: { iataCode: seg.destination?.iata_code, at: seg.arriving_at },
        carrierCode: seg.marketing_carrier?.iata_code,
        duration: seg.duration,
      })),
    })),
    price: { grandTotal: offer.total_amount, currency: offer.total_currency },
    validatingAirlineCodes: [offer.owner?.iata_code],
  };
}

// GET /api/search/airports?keyword=BER
router.get('/airports', async (req, res) => {
  const { keyword } = req.query;
  if (!keyword || keyword.length < 2) {
    return res.status(400).json({ error: 'keyword must be at least 2 characters' });
  }
  try {
    const data = await duffelGet(`/air/airports?query=${encodeURIComponent(keyword)}&suggested=false`);
    const locations = (Array.isArray(data) ? data : []).slice(0, 8).map((a) => ({
      iataCode: a.iata_code,
      name: a.name,
      cityName: a.city?.name,
      countryCode: a.city?.iata_country_code,
    }));
    res.json({ data: locations });
  } catch (err) {
    console.error('airports error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// POST /api/search/flights
router.post('/flights', async (req, res) => {
  const { origin, destination, departureDate, adults = 1 } = req.body;
  if (!origin || !destination || !departureDate) {
    return res.status(400).json({ error: 'origin, destination, departureDate required' });
  }
  try {
    const offerRequest = await duffelPost('/air/offer_requests', {
      slices: [{ origin, destination, departure_date: departureDate }],
      passengers: Array.from({ length: Number(adults) }, () => ({ type: 'adult' })),
      cabin_class: 'economy',
    });
    const offers = await duffelGet(
      `/air/offers?offer_request_id=${offerRequest.id}&limit=10&sort=total_amount`
    );
    res.json({ data: (Array.isArray(offers) ? offers : []).map(transformOffer) });
  } catch (err) {
    console.error('flights error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// POST /api/search/hotels
router.post('/hotels', async (req, res) => {
  const { cityCode, checkInDate, checkOutDate, adults = 1 } = req.body;
  if (!cityCode || !checkInDate || !checkOutDate) {
    return res.status(400).json({ error: 'cityCode, checkInDate, checkOutDate required' });
  }
  try {
    const results = await duffelPost('/stays/search', {
      check_in_date: checkInDate,
      check_out_date: checkOutDate,
      rooms: 1,
      guests: [{ type: 'adult', count: Number(adults) }],
      location: { radius: 10, geographic_coordinates: null, iata_city_code: cityCode },
    });
    const hotels = ((results && results.results) || []).slice(0, 10).map((h) => ({
      hotel: { name: h.accommodation?.name, cityCode, rating: h.accommodation?.rating },
      offers: [{ price: { total: h.cheapest_rate_total_amount, currency: h.cheapest_rate_currency } }],
    }));
    res.json({ data: hotels });
  } catch (err) {
    console.error('hotels error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// POST /api/search/cars
router.post('/cars', async (req, res) => {
  res.json({ data: [] });
});

module.exports = router;
