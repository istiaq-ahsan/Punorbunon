# Punorbunon

Punorbunon is a demo-first web app for turning donated fabric into handmade products and maker income. All people, orders, payments, and impact figures in the demo are fictional.

## Repository structure

- `client/` — React 18 and Vite frontend.
- `server/` — Phase 2 placeholder; no server code is implemented.
- `docs/` — product, design, stack, and workflow documentation.
- `.github/` — repository-specific Copilot instructions.

## Install and run

Use Node.js 20 or newer. From the repository root, install the client dependencies:

```sh
npm ci --prefix client
```

Start the app:

```sh
npm run dev
```

The root scripts also provide:

```sh
npm run build
npm run lint
npm test
```

`npm test` runs the Vitest unit suite and all five Playwright browser journeys. If Playwright Chromium is not installed on your machine, install it once:

```sh
npm --prefix client exec -- playwright install chromium
```

The app defaults to demo mode, so no environment file is required. Optional client variables are documented in [client/.env.example](./client/.env.example). `VITE_DATA_MODE=live` is not implemented yet and will display a provider error; do not set it for the demo.

## Demo accounts

Each account uses the password `demo1234`.

| Role | Email | Landing page |
|---|---|---|
| Admin | `admin@punorbunon.demo` | `/admin` |
| Trainer | `trainer@punorbunon.demo` | `/trainer` |
| Maker / seller | `maker@punorbunon.demo` | `/seller` |
| Delivery agent | `delivery@punorbunon.demo` | `/delivery` |
| Customer | `customer@punorbunon.demo` | `/` |

The login page's Demo accounts buttons fill the credentials for you. The floating RoleSwitcher can also change the current demo role and open that role's home page. Guests can browse and submit a donation without signing in.

## Reset demo data

Sign in as the admin and open `/admin/settings` (Settings in the admin sidebar). Choose **Reset demo data**, then confirm. This restores the original fictional seed and clears the demo shopping cart in the current browser. Demo records are stored in that browser's localStorage; resetting does not affect other browsers.

## Provider layer and a future API

The current data mode is `demo`: UI hooks call services, and the service/provider layer reads and writes mock data in browser localStorage. The provider selector in `client/src/providers/storefrontProvider.js` currently returns the mock storefront, cart, order, payment, and workflow providers. Its `live` branch deliberately throws because API providers do not exist yet. Authentication also uses the mock provider directly in `client/src/services/authService.js`.

When Phase 2 begins:

1. Implement the API endpoints and enforce roles, state transitions, audit entries, and money rules on the server.
2. Add API provider modules under `client/src/providers/api/` that implement the same provider operations and return the same shapes as the mock providers.
3. Add provider selection for those API modules, and route authentication through the same mode selection instead of its current direct mock import.
4. Read `VITE_API_URL` in the API client and set it alongside `VITE_DATA_MODE=live` only after all required providers and tests are ready.

Keep the existing hooks and screens independent of storage and transport. Follow [docs/stack.md](./docs/stack.md) and [docs/database-schema.md](./docs/database-schema.md); never copy demo records into a real database.

## Deploy to Vercel

The [client/vercel.json](./client/vercel.json) configures a Vercel project rooted at `client/` to install dependencies, build the Vite app, publish `dist`, and rewrite app routes to `index.html` for React Router.

1. Import this repository into Vercel and set **Root Directory** to `client`.
2. Leave the install, build, and output settings at their `vercel.json` values (`npm ci`, `npm run build`, and `dist`).
3. Keep `VITE_DATA_MODE` unset or set it to `demo`; `VITE_API_URL` is not used by the demo.
4. Deploy and smoke-test `/`, `/shop`, `/login`, and a nested route such as `/demo-guide`.

The site remains a client-side demo: accounts and transactions are fictional, mock payments do not move money, and demo state belongs to each visitor's browser.

## Five-minute walkthrough

See [docs/demo-script.md](./docs/demo-script.md) for the timed script covering all five demo journeys.
