# Lead Generator

A web app for freelancers and small agencies who sell to local businesses. You describe what you offer, pick a location and a business category, and the app finds matching businesses on Google Maps. Each lead gets a score, a priority tier and the problems that make it a good fit, such as no website or few reviews. From there you can run a website analysis, get AI-written contact suggestions for email, phone and LinkedIn, track the lead status and export everything to Excel.

This repository holds the frontend. The backend (search, scoring and AI analysis) is not part of it. A showcase mode replaces the backend with demo data, so the app runs on its own.

![Landing page](docs/landing.png)
![Saved leads with tiers, scores and problem filters](docs/saved-searches.png)

## Stack

- React 18 and TypeScript, built with Vite
- Tailwind CSS and Radix UI components
- Supabase for authentication
- Stripe for subscriptions and billing
- English and German UI
- Vitest and jsdom for unit tests

## Run it in showcase mode

No backend and no accounts needed.

```bash
cp .env.example .env
# in .env set VITE_SHOWCASE_MODE=true and leave the other values empty
npm install
npm run dev
```

Then open the URL from the terminal (usually http://localhost:3000) and go to the dashboard.

## Tests

```bash
npm test
```

The tests cover error message handling, the pending checkout flow between signup and Stripe, and validation of the stored business profile.

## Run it against a backend

1. Copy `.env.example` to `.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Leave `VITE_API_BASE_URL` empty and keep `VITE_API_PROXY_TARGET=http://127.0.0.1:4000`. The dev server then proxies `/api` to the backend.
4. `npm install` and `npm run dev`.

For a production build, use `.env.production.example` as the template and set `VITE_API_BASE_URL` to the backend URL if it runs on a separate domain. `npm run build` writes the bundle to `build/`.

## Notes

The legal pages (imprint and privacy policy) contain placeholder company data.
