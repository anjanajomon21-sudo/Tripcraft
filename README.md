# TripCraft — AI Travel Planner & Route Optimizer

Full-stack AI travel planner combining layered Framer Motion animations with real-world OpenStreetMap + OSRM route optimization, dynamic weather/schedule replanning, budget management, and MongoDB persistence.

## Features
- **Cinematic Landing Page & Animation System:** Shared-element preloader-to-navbar logo handoff, parallax depth, staggered destination cards (Munnar, Wayanad, Goa, Manali, Kashmir, Bali), animated SVG route showcase, and reduced-motion support.
- **Auth & MongoDB Persistence:** JWT + `bcryptjs` authentication (`register`, `login`, `logout`, protected dashboard) across `User`, `Trip`, `Itinerary`, `Place`, `Expense`, and `SavedRoute` collections.
- **Smart AI Trip Generator:** Server-side Gemini API integration grounded in OpenStreetMap & Wikipedia places (with curated fallback when `GEMINI_API_KEY` is omitted), supporting `Budget` / `Balanced` / `Luxury` styles, single-day regeneration, full regeneration, and inline editing.
- **Interactive Route Optimizer:** Leaflet + OpenStreetMap map with progressive route drawing, sequential markers, `flyTo` focus, OSRM (and optional OpenRouteService) road optimization, drag-and-drop reordering, and Original vs. Optimized comparison.
- **Phase 5 Smart Tools:** Dynamic conflict replanning with user approval modal, budget guard with affordable swaps, route-corridor nearby discovery, 5-factor Trip Health Score gauges, weather-smart packing assistant, and privacy-sanitized shareable links.

## Environment Variables

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`:
| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | Express API port |
| `CLIENT_URL` | No (default `http://localhost:5173`) | Frontend origin for CORS |
| `MONGODB_URI` | Yes (for Auth & Persistence) | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes (for Auth) | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | No (default `7d`) | JWT lifetime |
| `GEMINI_API_KEY` | Optional | Server-side Gemini API key |
| `GEMINI_MODEL` | No | Default `gemini-2.5-flash` |
| `OSRM_BASE_URL` | No | Default `https://router.project-osrm.org` |
| `OPENROUTESERVICE_API_KEY` | Optional | Secondary road routing fallback key |
| `OPEN_METEO_BASE_URL` | No | Default `https://api.open-meteo.com/v1` |
| `NOMINATIM_USER_AGENT` | No | User-Agent for OpenStreetMap requests |

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env` if overriding `VITE_API_BASE_URL`. Never put secrets in `client/.env`.

## Setup & Running
1. Install dependencies:
   - `npm --prefix server install`
   - `npm --prefix client install`
2. Run backend (`http://localhost:5000`):
   - `npm run dev:server`
3. Run frontend (`http://localhost:5173`):
   - `npm run dev:client`
4. Run tests & production build:
   - `npm --prefix server test`
   - `npm --prefix client run build`
