# AgriDron Solutions (`Agridron-Fronted`)

Web application for agricultural drone spraying management built with **Vue 3**, **PrimeVue 5**, **Pinia**, **Vue Router**, **Vue I18n**, and **Leaflet**, structured around Domain-Driven Design (DDD) bounded contexts.

- **Production Web App:** `https://agridron-frontend.onrender.com`
- **Production Backend API:** `https://agridron-backend.onrender.com/api/v1` (Swagger: `/swagger`)

## Tech Stack

- **Framework:** Vue 3.5 (`<script setup>`, Composition API)
- **Build Tool:** Vite 8
- **UI Library:** PrimeVue 5 (`@primeuix/themes/material`), PrimeIcons, PrimeFlex
- **Maps & GIS:** Leaflet 1.9 (`leaflet-map-canvas.vue`, geodesic polygon area calculation)
- **Routing & State:** Vue Router 5, Pinia 4
- **Internationalization:** Vue I18n 11 (`en` default, `es` toggle in header)
- **HTTP Client:** Axios 1.20 with JWT Bearer token interceptor and RFC 7807 Problem Details error handling

## Bounded Contexts & Modules

All application modules live under `src/` following `domain/`, `application/`, `infrastructure/`, and `presentation/` layers:

| Module | Scope |
|---|---|
| `src/iam/` | Authentication (`/sign-in`, `/sign-up`, `/verify-email`), JWT session (`iam.store.js`), role selection (`Farmer` / `Operator`) |
| `src/fieldManagement/` | Farms, Parcels (interactive Leaflet polygon drawing, geodesic area calculation, obstacle notes, soft-delete/reactivation), Crops, and Fumigation Areas |
| `src/flightOperations/` | Spray Missions lifecycle (configure, approve, start, pause, resume, reschedule, cancel, complete), Live Flight Telemetry Cockpit, Incidents feed, and Drone Fleet maintenance |
| `src/inventoryManagement/` | Chemical supplies (stock levels, restock, expiration tracking) and Nozzle catalog (condition toggle, CRUD) |
| `src/reporting/` | Mission reports, operational metrics, supply usage, and savings metrics |
| `src/weatherIntegration/` | Live weather conditions (Open-Meteo + reverse geocoding), spraying safety rules, and mission weather history |
| `src/shared/` | App shell (`layout.vue`), `BaseApi` / `BaseApiEndpoint` HTTP infrastructure, dashboard (`inicio-view.vue`), user settings (`configuracion-view.vue`), and terms (`/terms`) |

## Application Routes

### Public Routes
- `/sign-in` — User sign-in
- `/sign-up` — Account registration (`Farmer` / `Operator`)
- `/verify-email` — Email confirmation handler
- `/terms` (alias `/terminos`) — Terms, Conditions & Ethics notice

### Authenticated Routes
- `/home` (alias `/inicio`) — Dashboard KPIs, live weather widget, and recent missions
- `/farms` (alias `/fincas`), `/farms/edit/:id?` — Farm management
- `/parcels` (alias `/parcelas`), `/parcels/edit/:id?`, `/parcels/:id` — Parcel GIS management & fumigation areas
- `/crops` (alias `/cultivos`), `/crops/edit/:id?`, `/crops/:id` — Crop catalog
- `/misiones`, `/misiones/:id/monitoreo` — Spray mission planning and live telemetry cockpit
- `/drones`, `/drones/edit/:id?`, `/drones/:id` — Drone fleet and maintenance status
- `/clima` — Recorded mission weather history
- `/reports` (alias `/reportes`) — Analytics & reporting views
- `/inventory` (alias `/inventario`) — Chemicals and nozzles inventory
- `/settings` (alias `/configuracion`) — User profile, notification preferences, security, and live integration checks

## Prerequisites & Local Setup

- **Node.js:** `^22.18.0 || >=24.12.0`
- **npm**

```bash
npm install
```

### Run against the ASP.NET Core Backend (Recommended)

Configure `.env.development` (or copy `.env.example`) to point `VITE_API_BASE_URL` / `VITE_DEV_PROXY_TARGET` to your local or deployed AgriDron Backend (`http://localhost:5000` or `https://agridron-backend.onrender.com`), then start Vite:

```bash
npm run dev
```

The app runs at `http://localhost:5173`.

### Optional Local Mock Server (`json-server`)

For offline UI testing without the .NET backend:

```bash
npm run dev:full
```

This runs `json-server` on `http://localhost:3000` (`server/db.json`) concurrently with Vite.

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Starts Vite development server |
| `npm run build` | Builds production bundle into `dist/` |
| `npm run preview` | Previews production build locally |
| `npm run server` | Starts optional local `json-server` mock API on port `3000` |
| `npm run dev:full` | Starts mock API and Vite dev server concurrently |
| `npm run dev:staging` | Starts Vite in `staging` mode |

## Environment Variables

Configured via `.env.development`, `.env.production`, and resolved in `src/config/env.js`:

- `VITE_API_BASE_URL` — Base API URL (`/api/v1` or `https://agridron-backend.onrender.com/api/v1`)
- `VITE_DEV_PROXY_TARGET` — Vite dev proxy target (`http://localhost:5000` / `http://localhost:3000`)
- Endpoint paths: `VITE_SIGNIN_ENDPOINT_PATH`, `VITE_SIGNUP_ENDPOINT_PATH`, `VITE_VERIFY_EMAIL_ENDPOINT_PATH`, `VITE_SIGNOUT_ENDPOINT_PATH`, `VITE_USERS_ENDPOINT_PATH`, `VITE_FARMS_ENDPOINT_PATH`, `VITE_PARCELS_ENDPOINT_PATH`, `VITE_CROPS_ENDPOINT_PATH`, `VITE_FUMIGATION_AREAS_ENDPOINT_PATH`, `VITE_MISSIONS_ENDPOINT_PATH`, `VITE_DRONES_METRICS_ENDPOINT_PATH`, `VITE_TELEMETRY_ENDPOINT_PATH`, `VITE_INCIDENTS_ENDPOINT_PATH`, `VITE_CHEMICALS_ENDPOINT_PATH`, `VITE_NOZZLES_ENDPOINT_PATH`, `VITE_WEATHER_RECORDS_ENDPOINT_PATH`, `VITE_MISSION_REPORTS_ENDPOINT_PATH`, `VITE_MISSION_HISTORIES_ENDPOINT_PATH`, `VITE_OPERATIONAL_METRICS_ENDPOINT_PATH`, `VITE_PERFORMANCE_INDICATORS_ENDPOINT_PATH`.
