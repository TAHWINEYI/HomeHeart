# Home Heart

Home Heart is a diaspora-first dating platform for Africans living abroad. This repository now packages three deployable layers:

- `web/` experience powered by the existing Next.js app in the project root
- `backend/` TypeScript API for matching, subscriptions, and verification orchestration
- `mobile/home_heart/` Flutter client for Android, iOS, and web support

The product is designed around intentional relationships, document-backed trust, and culturally relevant matching.

## Product rules

- Dating is limited to male and female matching preferences.
- Matching is boosted by shared city, country of residence, and country of origin.
- Users must submit a valid passport or national ID before becoming visible in discovery.
- Subscriptions are monthly only:
  - `weekday_monthly`: USD 10 for access on weekdays during the month
  - `weekend_monthly`: USD 5 for weekend-only access during the month

## Repository structure

```text
afrilink/
|-- app/                      # Existing Next.js web experience
|-- backend/                  # New TypeScript API layer
|-- mobile/home_heart/        # Flutter mobile app
|-- server/                   # Shared TS domain logic used by route handlers
|-- supabase/
|   |-- migrations/
|   |   |-- 001_initial_schema.sql
|   |-- seed.sql
|-- .env.local.example
```

## Local setup

### 1. Web app

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

### 2. TypeScript backend

```bash
cd backend
npm install
npm run dev
```

The backend runs on `http://localhost:4000` by default.

### 3. Flutter app

```bash
cd mobile/home_heart
flutter pub get
flutter run
```

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql`.
3. Run `supabase/seed.sql` if you want sample profiles.
4. Create a private storage bucket named `identity-documents`.
5. Add project keys and service role credentials to `.env.local` and `backend/.env`.

### Create an admin user

1. Register the user normally in the app so they exist in `auth.users`.
2. Let them complete onboarding once so a `profiles` row is created.
3. In the Supabase SQL editor, promote them with:

```sql
update public.profiles
set role = 'admin'
where user_id = 'YOUR_AUTH_USER_UUID';
```

Once `role = 'admin'`, that user can access `/admin`.

## Stripe setup

Create two recurring monthly prices in Stripe:

- `STRIPE_PRICE_WEEKDAY_MONTHLY` for the USD 10 weekday access plan
- `STRIPE_PRICE_WEEKEND_MONTHLY` for the USD 5 weekend access plan

Configure your webhook endpoint to point at:

- Web: `/api/subscriptions/webhook`
- API: `/v1/subscriptions/webhook`

## Deployment

- Web app: Vercel
- Backend: Railway, Render, Fly.io, or ECS
- Database and storage: Supabase
- Mobile: Flutter builds for Play Store, App Store, and Flutter web

## Packaging

After updates, you can package the source for handoff with PowerShell:

```powershell
Compress-Archive -Path app,components,lib,server,backend,mobile,public,supabase,types,package.json,tsconfig.json,next.config.js,tailwind.config.ts,postcss.config.js,.env.local.example -DestinationPath dist\home-heart-source.zip -Force
```

## Core implementation highlights

- Supabase RLS protects profiles, matches, identity documents, and chat.
- Matching scores are computed from opposite-gender compatibility plus shared residence and origin.
- Verification supports passport and national ID uploads with manual review fallback.
- The Flutter client mirrors the same discovery and trust model as the web product.
