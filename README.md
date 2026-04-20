# UrbanPulse — Predictive Urban Growth Analytics Platform

> A production-ready full-stack geospatial analytics platform that identifies high-growth real estate investment zones using multi-source data ingestion, ML-powered predictions, and interactive visualizations.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│   React 18 + Tailwind CSS + Zustand + TanStack Query                │
│   Leaflet Maps │ Recharts │ React Router v6                         │
└────────────────────────────┬────────────────────────────────────────┘
                             │ REST API (JWT Auth)
┌────────────────────────────▼────────────────────────────────────────┐
│                        API LAYER                                    │
│   Node.js + Express │ Helmet │ Rate Limiting │ Winston Logging       │
│                                                                     │
│   Routes:  /auth  /zones  /listings  /infrastructure               │
│            /analytics  /predictions  /dashboard                     │
└──────┬──────────────────────────┬──────────────────────────────────┘
       │                          │
┌──────▼──────────┐    ┌──────────▼─────────────────────────────────┐
│  DATA INGESTION  │    │          ANALYTICS ENGINE                  │
│  Mock APIs       │    │                                            │
│  99acres mock    │    │  Growth Velocity Score Engine              │
│  MagicBricks     │    │  ├─ Infrastructure Score (35%)             │
│  Municipal PDFs  │    │  ├─ Price Trend Score (25%)                │
│                  │    │  ├─ Listing Density Score (20%)            │
└──────────────────┘    │  └─ Rental Demand Score (20%)              │
                        │                                            │
                        │  ML Prediction Engine                      │
                        │  ├─ Linear Regression (simple-statistics)  │
                        │  ├─ Exponential Smoothing                  │
                        │  └─ Infrastructure Pipeline Boost          │
                        └──────────────────────────────────────────┘
                                           │
                        ┌──────────────────▼───────────────────────┐
                        │              MONGODB                      │
                        │  Collections:                             │
                        │  ├─ zones (geospatial + scores)           │
                        │  ├─ listings (properties)                 │
                        │  ├─ infrastructure (projects)             │
                        │  └─ users (auth + preferences)            │
                        └──────────────────────────────────────────┘
```

---

## Folder Structure

```
urban-growth-platform/
├── backend/
│   ├── config/
│   │   └── database.js              # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js        # JWT auth logic
│   │   ├── zoneController.js        # Zone CRUD + geospatial
│   │   ├── analyticsController.js   # Heatmap, city analytics
│   │   └── predictionController.js  # ML forecast endpoints
│   ├── middleware/
│   │   └── auth.js                  # JWT protect/authorize
│   ├── models/
│   │   ├── Zone.js                  # Core zone schema
│   │   ├── Listing.js               # Property listings
│   │   ├── Infrastructure.js        # Govt projects
│   │   └── User.js                  # User + preferences
│   ├── routes/
│   │   ├── auth.js
│   │   ├── zones.js
│   │   ├── listings.js
│   │   ├── infrastructure.js
│   │   ├── analytics.js
│   │   ├── predictions.js
│   │   └── dashboard.js
│   ├── services/
│   │   ├── growthScoreEngine.js     # Growth Velocity Score algorithm
│   │   ├── predictionEngine.js      # ML price prediction
│   │   └── dataIngestion.js         # Mock API data fetching
│   ├── utils/
│   │   └── logger.js                # Winston logger
│   ├── data/
│   │   └── seed.js                  # Database seeder (22 zones, 8 cities)
│   ├── server.js
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UI/
│   │   │   │   ├── Layout.jsx           # App shell + sidebar
│   │   │   │   └── SharedComponents.jsx # StatCard, Badge, ScoreRing...
│   │   │   ├── Dashboard/
│   │   │   │   ├── ZoneCard.jsx         # Zone summary card
│   │   │   │   ├── FilterPanel.jsx      # Filter sidebar
│   │   │   │   └── InfrastructureList.jsx
│   │   │   ├── Map/
│   │   │   │   └── InteractiveMap.jsx   # Leaflet + heatmap
│   │   │   └── Charts/
│   │   │       ├── PriceTrendChart.jsx  # AreaChart history
│   │   │       ├── PredictionChart.jsx  # 5-yr forecast + bands
│   │   │       └── CityComparisonChart.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx        # Main dashboard
│   │   │   ├── MapPage.jsx              # Full-screen map
│   │   │   ├── ZoneDetailPage.jsx       # Per-zone analysis
│   │   │   ├── AnalyticsPage.jsx        # City analytics
│   │   │   ├── InfrastructurePage.jsx
│   │   │   └── RecommendationsPage.jsx  # AI recommendations
│   │   ├── hooks/
│   │   │   └── useData.js               # TanStack Query hooks
│   │   ├── services/
│   │   │   └── api.js                   # Axios + interceptors
│   │   ├── store/
│   │   │   └── index.js                 # Zustand stores
│   │   ├── utils/
│   │   │   └── helpers.js               # Formatters + constants
│   │   ├── App.jsx
│   │   ├── index.js
│   │   └── index.css
│   ├── public/
│   │   └── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Tailwind CSS, Zustand, TanStack Query |
| Maps | Leaflet + React-Leaflet |
| Charts | Recharts (AreaChart, BarChart, RadarChart, ComposedChart) |
| Backend | Node.js 20, Express 4 |
| Database | MongoDB 7 with Mongoose ODM |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| ML/Stats | simple-statistics (linear regression, median, std dev) |
| Logging | Winston |
| DevOps | Docker + Docker Compose |

---

## Setup Instructions

### Option A: Docker (Recommended — Zero Config)

```bash
# 1. Clone the project
git clone <your-repo>
cd urban-growth-platform

# 2. Start all services (MongoDB + Backend + Frontend)
docker-compose up --build

# 3. Seed the database (in a new terminal)
docker exec urban_growth_backend node data/seed.js

# 4. Open your browser
open http://localhost:3000
```

---

### Option B: Manual Setup

#### Prerequisites
- Node.js 18+
- MongoDB 6+ running locally on port 27017
- npm or yarn

#### 1. Backend setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env: set MONGO_URI, JWT_SECRET

# Create logs directory
mkdir -p logs

# Start backend
npm run dev   # http://localhost:5000
```

#### 2. Seed the database

```bash
cd backend
node data/seed.js
```

This creates:
- **22 zones** across 8 cities (Mumbai, Bangalore, Hyderabad, Pune, Delhi, Noida, Gurugram, Chennai)
- **12 infrastructure projects** (metros, highways, IT parks, airports)
- **300–500 listings** (randomized)
- **3 users** (admin, analyst, user)

#### 3. Frontend setup

```bash
cd frontend

# Install dependencies
npm install

# Start frontend
npm start   # http://localhost:3000
```

---

## API Reference

### Authentication
```
POST /api/auth/register     Create account
POST /api/auth/login        Get JWT token
GET  /api/auth/me           Current user profile
PUT  /api/auth/preferences  Update investment preferences
```

### Zones
```
GET  /api/zones             List zones (filters: city, minScore, maxPrice, etc.)
GET  /api/zones/map         Lightweight for map rendering
GET  /api/zones/:id         Full zone details
GET  /api/zones/cities/list All available cities
GET  /api/zones/nearby      Zones near GPS coordinates
POST /api/zones/:id/recalculate  Force score recalculation
```

### Analytics
```
GET /api/analytics/heatmap/:city      Heatmap points for Leaflet
GET /api/analytics/city/:city         Full city analytics
GET /api/analytics/recommendations    AI-filtered investment picks
GET /api/analytics/compare?ids=...    Side-by-side zone comparison
GET /api/analytics/market-pulse       All-India market overview
```

### Predictions
```
GET  /api/predictions/zone/:id     5-year forecast for zone
GET  /api/predictions/city/:city   City-level aggregate forecast
POST /api/predictions/regenerate/:city  Force ML recalculation
```

### Dashboard
```
GET  /api/dashboard/summary    Aggregated dashboard stats
POST /api/dashboard/refresh    Trigger data ingestion pipeline
```

---

## Growth Velocity Score Algorithm

```
GrowthScore = (Infrastructure × 0.35)
            + (PriceTrend × 0.25)
            + (ListingDensity × 0.20)
            + (RentalDemand × 0.20)

Infrastructure Score:
  - Counts active projects within 5km radius
  - Weighted by category (metro=10, airport=9, IT park=8, highway=7...)
  - Multiplied by status (under_construction=1.0, tendered=0.7, announced=0.5)
  - Budget bonus for large projects

Price Trend Score:
  - 6-month CAGR of avg price/sqft
  - Growth >12% → score 75-100
  - Growth 5-12% → score 50-75
  - Declining → score 0-20

Listing Density Score:
  - Listings per km² of zone area
  - 20+/km² → 80+ score

Rental Demand Score:
  - Based on avg annual rental yield
  - 4-6% yield → 70-90 score (sweet spot for India)

Undervalued Flag:
  - growthScore.overall > 65 AND price < 85% of city median
```

---

## ML Prediction Model

```
Prediction = (0.6 × LinearRegression) + (0.4 × ExponentialSmoothing)
           + InfrastructurePipelineBoost
           + GrowthScoreBonus

- Linear regression on 24-month price history
- Exponential smoothing (α=0.4) on last 12 months
- R² confidence score decreases by 8% per year out
- Infrastructure boost: up to 5% annually for zones with high infra score
- Max prediction cap: +30% YoY, floor: -5% YoY
```

---

## Login Credentials (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@urbanpulse.in | Admin@123 |
| Analyst | priya@example.com | Test@123 |
| User | rahul@example.com | Test@123 |

---

## Key Features

- **Live Growth Heatmap** — Leaflet-based with intensity overlay per zone
- **ML 5-Year Forecast** — Linear regression + exponential smoothing with confidence bands
- **Zone Comparison** — Add up to 5 zones to side-by-side comparison table
- **Undervalued Detection** — Zones with high growth score but below-median pricing
- **Investment Recommendations** — Filterable AI-ranked zone list with buy reasons
- **Infrastructure Pipeline** — Track govt projects and their estimated price impact
- **Role-based Access** — Admin/Analyst/User with JWT

---

## Production Considerations

1. **Replace mock APIs** with real scrapers (Puppeteer/Playwright for 99acres, MagicBricks)
2. **Add Redis caching** for heatmap and analytics endpoints
3. **Use node-cron scheduler** (already imported) for nightly score recalculation
4. **Add Mongoose indexes** are already defined for geospatial queries
5. **Swap to Mapbox** for higher quality tiles (token needed)
6. **SSL/HTTPS** — use nginx reverse proxy in production
7. **MongoDB Atlas** — replace local connection string for cloud deployment
