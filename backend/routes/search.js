const express = require('express');
const fetch = require('node-fetch');
const router = express.Router();

const AMADEUS_BASE = 'https://test.api.amadeus.com';

let tokenCache = { token: null, expiresAt: 0 };

async function getAmadeusToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const resp = await fetch(`${AMADEUS_BASE}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.AMADEUS_API_KEY,
      client_secret: process.env.AMADEUS_API_SECRET,
    }),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Amadeus auth failed: ${resp.status} ${text}`);
  }

  const data = await resp.json();
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return tokenCache.token;
}

async function amadeusGet(path, token) {
  const resp = await fetch(`${AMADEUS_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Amadeus request failed: ${resp.status} ${text}`);
  }
  return resp.json();
}

// GET /api/search/airports?keyword=BER
router.get('/airports', async (req, res) => {
  const { keyword } = req.query;
  if (!keyword || keyword.length < 2) {
    return res.status(400).json({ error: 'keyword must be at least 2 characters' });
  }
  try {
    const token = await getAmadeusToken();
    const data = await amadeusGet(
      `/v1/reference-data/locations?subType=AIRPORT&keyword=${encodeURIComponent(keyword)}&page[limit]=8`,
      token
    );
    const locations = (data.data || []).map((loc) => ({
      iataCode: loc.iataCode,
      name: loc.name,
      cityName: loc.address?.cityName,
      countryCode: loc.address?.countryCode,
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
    const token = await getAmadeusToken();
    const data = await amadeusGet(
      `/v2/shopping/flight-offers?originLocationCode=${origin}&destinationLocationCode=${destination}&departureDate=${departureDate}&adults=${adults}&max=10&currencyCode=EUR`,
      token
    );
    res.json({ data: data.data || [], dictionaries: data.dictionaries });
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
    const token = await getAmadeusToken();
    // Step 1: get hotel list by city
    const listData = await amadeusGet(
      `/v1/reference-data/locations/hotels/by-city?cityCode=${cityCode}&radius=5&radiusUnit=KM`,
      token
    );
    const hotelIds = (listData.data || []).slice(0, 20).map((h) => h.hotelId).join(',');
    if (!hotelIds) return res.json({ data: [] });

    // Step 2: get offers
    const offersData = await amadeusGet(
      `/v3/shopping/hotel-offers?hotelIds=${hotelIds}&checkInDate=${checkInDate}&checkOutDate=${checkOutDate}&adults=${adults}&roomQuantity=1&currency=EUR`,
      token
    );
    res.json({ data: offersData.data || [] });
  } catch (err) {
    console.error('hotels error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// POST /api/search/cars
router.post('/cars', async (req, res) => {
  const { pickupLocationCode, pickupDateTime, returnDateTime } = req.body;
  if (!pickupLocationCode || !pickupDateTime || !returnDateTime) {
    return res.status(400).json({ error: 'pickupLocationCode, pickupDateTime, returnDateTime required' });
  }
  try {
    const token = await getAmadeusToken();
    const data = await amadeusGet(
      `/v1/shopping/transfer-offers?startLocationCode=${pickupLocationCode}&startDateTime=${pickupDateTime}&endLocationCode=${pickupLocationCode}&endDateTime=${returnDateTime}&transferType=PRIVATE`,
      token
    );
    res.json({ data: data.data || [] });
  } catch (err) {
    console.error('cars error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

module.exports = router;
