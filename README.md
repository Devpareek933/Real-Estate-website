# Sikar Real-Estaters

Full-stack real estate platform featuring verified residential apartments, courtyard villas, gated plots, and Grade-A commercial spaces across India with INR pricing, area conversion (`sq. ft.` / `sq. yd` gaj), interactive EMI calculation, lead capture, saved property comparison, authentication, and an admin dashboard.

## Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **Backend**: Express + TypeScript (`server.ts`) with Zod validation and unified JSON error handling
- **Database**: PostgreSQL (Cloud SQL) via Drizzle ORM (`src/db/schema.ts`)
- **Authentication**: Firebase Auth (Google Sign-In) + Email/Password (`bcryptjs` + `jose` HTTP-only cookies) with role-based access (`admin`, `agent`, `buyer`)
- **Media Uploads**: Local `/public/uploads` fallback (with optional Cloudinary credentials documented in `.env.example`)

> **Note on Environment**: AI Studio's managed Cloud SQL environment provisions PostgreSQL with Drizzle ORM on React + Vite + Express.

## Local Setup

```bash
npm install
cp .env.example .env
# Fill in SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME, SQL_ADMIN_USER, SQL_ADMIN_PASSWORD, and optional JWT_SECRET
npm run db:push
npm run db:seed
npm run dev
```

The server listens on `http://localhost:3000`.

## API Overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/properties` (supports `city`, `listingType`, `propertyType`, `minPrice`, `maxPrice`, `beds`, `amenities`, `q`, `sort`, `page`, `limit`)
- `GET /api/properties/:slug`
- `POST /api/inquiries`
- `GET /api/saved`, `POST /api/saved/:propertyId`, `DELETE /api/saved/:propertyId`
- `GET /api/admin/overview`, `GET /api/admin/properties`, `POST /api/admin/properties`, `PATCH /api/admin/properties/:id`, `DELETE /api/admin/properties/:id`
- `POST /api/admin/upload`
- `GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/:id`
