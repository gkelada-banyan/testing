# Worship World - Setup Guide

Step-by-step instructions to deploy Worship World from scratch.

## Prerequisites

- Node.js 18+ installed ([nodejs.org](https://nodejs.org))
- A [Supabase](https://supabase.com) account (free tier works)
- A [Stripe](https://stripe.com) account (test mode for development)
- A [Cloudflare R2](https://developers.cloudflare.com/r2/) or AWS S3 bucket
- (Optional) [Vercel](https://vercel.com) account for deployment

---

## 1. Clone and Install

```bash
cd worship-world
npm install
```

## 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Go to **Settings > API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon/public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
3. Go to **SQL Editor** and paste the contents of `supabase/migrations/001_initial.sql`. Click **Run**.
4. Go to **Authentication > Providers** and enable **Email** (with or without email confirmation).

## 3. Set Up Stripe

1. Log in to [Stripe Dashboard](https://dashboard.stripe.com) (use test mode).
2. Go to **Products** and create 3 products with these prices:
   - "10 Credits" → one-time price $2.99 → copy the Price ID
   - "50 Credits" → one-time price $9.99 → copy the Price ID
   - "200 Credits" → one-time price $29.99 → copy the Price ID
3. Go to **Developers > API keys**:
   - Copy `Publishable key` → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - Copy `Secret key` → `STRIPE_SECRET_KEY`
4. Set up the webhook (see section 6 below).

## 4. Set Up Object Storage (R2 or S3)

### Cloudflare R2 (recommended)
1. Go to Cloudflare Dashboard > R2.
2. Create a bucket named `worship-world`.
3. Go to **R2 > Manage R2 API Tokens** and create a token with read/write access.
4. Set these env vars:
   ```
   STORAGE_PROVIDER=r2
   S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
   S3_REGION=auto
   S3_ACCESS_KEY_ID=<your-r2-access-key>
   S3_SECRET_ACCESS_KEY=<your-r2-secret-key>
   S3_BUCKET_NAME=worship-world
   ```

### AWS S3
1. Create an S3 bucket in AWS Console.
2. Create an IAM user with S3 read/write permissions.
3. Set these env vars:
   ```
   STORAGE_PROVIDER=s3
   S3_ENDPOINT=  (leave empty for AWS)
   S3_REGION=us-east-1
   S3_ACCESS_KEY_ID=<your-aws-access-key>
   S3_SECRET_ACCESS_KEY=<your-aws-secret-key>
   S3_BUCKET_NAME=<your-bucket-name>
   ```

## 5. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in all values from steps 2-4.

## 6. Stripe Webhook Setup

### Local Development (with Stripe CLI)

```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe login

# Forward webhooks to your local server
stripe listen --forward-to http://localhost:3000/api/stripe/webhook

# Copy the webhook signing secret (starts with whsec_...)
# Set it as STRIPE_WEBHOOK_SECRET in .env.local
```

### Production (Vercel)

1. In Stripe Dashboard, go to **Developers > Webhooks**.
2. Click **Add endpoint**.
3. URL: `https://your-domain.vercel.app/api/stripe/webhook`
4. Events to listen for: `checkout.session.completed`
5. Copy the signing secret → `STRIPE_WEBHOOK_SECRET`

## 7. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 8. Create Admin User

1. Sign up through the app UI.
2. Run the seed script:

```bash
npx tsx scripts/seed-admin.ts your-email@example.com
```

This promotes the user to admin and grants 100 credits.

## 9. Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Set all environment variables in the Vercel dashboard under **Settings > Environment Variables**.

---

## Bible Translation Notes

- **WEB (World English Bible)** and **KJV (King James Version)**: free, public domain. Available by default via bible-api.com.
- **Arabic Van Dyke (SVD)**: fetched from getbible.net (public API). Availability may vary.
- **ESV**: copyrighted by Crossway. Requires a licensed API key from [api.esv.org](https://api.esv.org). Set `ESV_API_KEY` to enable.
- **Dutch HSV**: requires a licensed source. Set `BIBLE_API_KEY` and implement the provider to enable.

The app works end-to-end with WEB/KJV (English) and SVD (Arabic) out of the box.

## Defaults and Assumptions

- New users get **3 free credits** on signup.
- Hymn Franco-Arabic is generated via deterministic character-level transliteration (not perfect but consistent).
- Hymn English translation uses a basic worship vocabulary dictionary. For better results, provide manual English text or integrate an LLM (set `LLM_API_KEY`).
- All generated PPTs are saved to the shared public library automatically.
- Slide font sizes are automatically calculated to fit content within safe margins.
