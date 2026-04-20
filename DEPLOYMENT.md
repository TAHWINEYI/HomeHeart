# HomeHeart Deployment Guide

## Recommended hosting stack

- Frontend and API routes: Vercel
- Database, Auth, Storage, Realtime: Supabase
- Payments: Stripe
- Identity review callback: your hosted `https://<domain>/api/verification`

This is the best fit for this codebase because the app is built on Next.js App Router with server routes, and it already depends on Supabase for Postgres, Auth, Storage, and Realtime.

## Why this stack

- Vercel is the most natural deployment target for Next.js and gives the best out-of-the-box performance for this app.
- Supabase already powers the application's data layer, auth, uploads, and chat realtime flows.
- This avoids splitting the app across multiple custom servers unless you need that later.

## Before deployment

1. Create or confirm these services:
   - Vercel project
   - Supabase project
   - Stripe account with real subscription prices
   - Smile Identity account if you want live verification callbacks
2. In Supabase, run every SQL migration in the `supabase/migrations/` folder in order.
3. Create these storage buckets if they do not already exist:
   - `identity-documents`
   - `chat-media`
   - avatar bucket used by the profile upload route
4. In Supabase Auth settings:
   - enable email confirmation
   - add your production redirect URLs
   - add your reset password URL

## Environment variables to add in Vercel

Set these in Vercel Project Settings -> Environment Variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_WEEKLY=
STRIPE_PRICE_MONTHLY=

SMILE_PARTNER_ID=
SMILE_API_KEY=
SMILE_CALLBACK_URL=https://your-domain.com/api/verification
```

If your local `.env.local` contains older plan variable names, mirror the names currently used in the deployed code and Vercel settings.

## Vercel deployment steps

### Option 1: Dashboard

1. Push this project to GitHub, GitLab, or Bitbucket.
2. In Vercel, click `Add New -> Project`.
3. Import the repository.
4. Let Vercel detect Next.js automatically.
5. Add the environment variables above.
6. Deploy.

### Option 2: CLI

```powershell
npm i -g vercel
vercel
vercel --prod
```

## Post-deploy checklist

1. Open the production site.
2. Register a test account.
3. Confirm the email and sign in.
4. Complete onboarding and upload the selfie holding ID.
5. Test follow, open chat, send messages, unread badge, and subscription checkout.
6. In Stripe, configure the webhook endpoint:
   - `https://your-domain.com/api/subscriptions/webhook`
7. In Smile Identity, point callbacks to:
   - `https://your-domain.com/api/verification`

## Performance guidance

- Keep Vercel functions in the region closest to your Supabase project.
- Put Supabase in the region closest to your main users if possible.
- Use Vercel production deploys for real performance testing, not `npm run dev`.
- Keep large chat/image traffic in Supabase Storage rather than in-app file handling.

## Scaling path

Start with:
- Vercel Pro
- Supabase Pro

Upgrade later if needed:
- Vercel Enterprise for stronger SLAs and multi-region failover controls
- Supabase add-ons for more compute, realtime headroom, replicas, or PITR

## Best hosting recommendation

For this exact codebase, use Vercel for the app and Supabase for the platform services.

That gives you the best mix of:
- speed
- operational simplicity
- scalability
- reliability
- availability
- lowest deployment friction
