# IMFtravel — Deploy Guide

## Prerequisites
- GitHub account
- Render.com account (free tier works)
- Amadeus API credentials → https://developers.amadeus.com (free test account)

---

## 1. Amadeus API Keys

1. Sign up at https://developers.amadeus.com
2. Create a new app → copy **API Key** and **API Secret**
3. The test environment base URL is already set: `https://test.api.amadeus.com`

---

## 2. Push to GitHub

```bash
cd /path/to/IMFTRAVEL
git init
git add .
git commit -m "feat: initial IMFtravel MVP"
# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/imftravel.git
git push -u origin main
```

---

## 3. Deploy Backend on Render

1. Go to https://dashboard.render.com → **New → Web Service**
2. Connect GitHub repo, select root dir: `backend`
3. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Region:** Frankfurt
4. Add Environment Variables:
   - `AMADEUS_API_KEY` = your key
   - `AMADEUS_API_SECRET` = your secret
   - `ALLOWED_ORIGINS` = `https://imftravel-frontend.onrender.com` (your frontend URL)
5. Deploy → wait for green ✓
6. Test: `curl https://imftravel-backend.onrender.com/api/health`

---

## 4. Deploy Frontend on Render

1. **New → Static Site**
2. Connect same repo, root dir: `frontend`
3. Settings:
   - **Build command:** `npm install && npm run build`
   - **Publish dir:** `dist`
4. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://imftravel-backend.onrender.com`
5. Deploy → open the URL

---

## 5. Verify

- `GET /api/health` → `{"status":"ok"}`
- Frontend loads globe + stars
- Click Search → panel opens
- Type airport code → autocomplete shows suggestions
- Submit search → skeleton cards appear, then results

---

## Local Development

```bash
# Backend
cd backend && npm install
cp .env.example .env   # fill in credentials
npm run dev            # http://localhost:3001

# Frontend (separate terminal)
cd frontend && npm install
npm run dev            # http://localhost:5173
```

The Vite dev proxy forwards `/api/*` → `localhost:3001` automatically.
