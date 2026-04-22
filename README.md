# IMFtravel

Travel search app with 3D Earth & stars background.

**Search flights, hotels, and rental cars** via Amadeus API — available in DE / EN / RU.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite, inline CSS (no UI libs) |
| Backend | Node.js + Express, Amadeus REST API |
| Deploy | Render.com (render.yaml included) |
| i18n | DE / EN / RU (translations.js) |

## Features

- Animated Canvas globe with stars
- Airport autocomplete (IATA codes)
- Skeleton loading cards
- Flight / hotel / car search
- Token-cached Amadeus auth (auto-refresh)
- Rate limiting + CORS + Helmet security

## Quick start

```bash
cd backend && npm install && cp .env.example .env
# Edit .env with your Amadeus credentials
npm run dev

# New terminal:
cd frontend && npm install && npm run dev
```

Open http://localhost:5173

See [DEPLOY.md](DEPLOY.md) for full Render.com deployment guide.
