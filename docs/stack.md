# Punorbunon Tech Stack

**Language rule:** plain JavaScript and JSX only. No TypeScript. Quality is protected by ESLint, JSDoc comments on service functions, and tests.

## 1. Phase 1: demo-first frontend (build now)
| Layer | Choice | Why |
|---|---|---|
| Framework | React 18 with Vite (JavaScript template) | Fast dev server, simple setup |
| Routing | React Router v6 | One app with role-prefixed routes |
| Styling | Tailwind CSS 3 | Matches rounded-card design; tokens in `tailwind.config.js` |
| Forms | React Hook Form | Less boilerplate, good validation |
| Validation | Zod (works in plain JS) | Same schemas can be reused on the backend later |
| Server state | TanStack Query | Caching and loading states over the service layer |
| Client state | React Context (auth, cart, language) | Small app, no extra library |
| Icons | lucide-react | Consistent icon set |
| Charts | Recharts | Admin dashboard charts |
| Dates | date-fns | Relative dates ("3 days ago") |
| Mock data store | `localStorage` wrapped in a small `db.js` | Data survives refresh; reset button restores seed |
| IDs | `crypto.randomUUID()` | No library needed |
| Notifications | Toast library (react-hot-toast) | Simple feedback |
| Testing | Vitest and React Testing Library; Playwright for the five journeys | Matches the PRD test plan |
| Lint and format | ESLint, Prettier | Consistent code |
| Hosting | Vercel or Netlify (static) | Free, one-click deploy for competition link |

## 2. Core architecture: the service layer
Screens never read mock data directly. They call services, and services call a **data provider**.

```
Page / Component
      |
   hooks (useProducts, useOrders ...)   <- TanStack Query
      |
   services/*.js                          <- business rules, role checks, audit, state machine
      |
   provider (mock now, api later)         <- one switch: VITE_DATA_MODE
      |
   mock/db.js (localStorage)   OR   api/client.js (fetch /api/v1)
```

Rules:
1. No hard-coded arrays in components.
2. Business rules (price split, status transitions, earnings creation) live in `services/` and `lib/`, not in components.
3. Every service function is async and returns the same shape the real API will return.
4. `VITE_DATA_MODE=demo` uses the mock providers. `VITE_DATA_MODE=live` is reserved for Phase 2; the current selector throws because API providers are not implemented yet.

### Swappable providers
| Interface | Demo implementation | Real implementation (phase 2, planned) |
|---|---|---|
| `authProvider` | Email + password against mock users | Phone OTP or email login via API |
| `paymentProvider` | Mock bKash and Nagad (always succeeds, or fails on a test phone) | bKash and Nagad merchant APIs |
| `payoutProvider` | Marks payout paid with a fake reference | bKash or Nagad disbursement, or manual entry |
| `notificationProvider` | Console log plus in-app list | SMS gateway and email service |
| `storageProvider` | Data URL in localStorage | Cloudinary or S3-compatible storage |

Today, `client/src/providers/storefrontProvider.js` selects the mock storefront, cart, order, payment, and workflow providers. There is no API provider directory yet, and `authService.js` currently imports the mock auth provider directly. Phase 2 must add API implementations with matching operations and response shapes, route authentication through mode selection too, and only then enable `live`. `VITE_API_URL` is documented for that future API client but is not consumed by the demo.

## 3. Project structure
Paths below are relative to the repository root.

```
punorbunon/
  client/public/
  client/src/app/                 App.jsx, router.jsx, providers.jsx
  client/src/components/ui/       Button, Card, StatCard, StatusChip, DataTable, Modal, Toast ...
  client/src/components/layout/   Navbar, Sidebar, BottomTabs, DemoBanner, RoleSwitcher
  client/src/components/shared/   ProductCard, MakerCard, Timeline, PriceSplitPreview, ImageUploader
  client/src/pages/public/        Home, Shop, ProductDetail, Makers, MakerProfile, Donate, Login, Register
  client/src/pages/account/       Cart, Checkout, Orders, OrderDetail, Donations
  client/src/pages/seller/        Dashboard, Bundles, Briefs, Pieces, PieceForm, Earnings
  client/src/pages/trainer/       Dashboard, Review, ReviewDetail, Cohorts
  client/src/pages/delivery/      Tasks, PickupDetail, OrderDetail
  client/src/pages/admin/         Dashboard, Donations, Sorting, Users, Products, Orders, Payouts, Settings
  client/src/services/            authService, productService, donationService, pieceService, ...
  client/src/providers/           mock/ and api/ data providers
  client/src/state/               stateMachine.js, audit.js
  client/src/lib/                 priceSplit.js, format.js, i18n.js, constants.js, guards.js
  client/src/hooks/               useAuth, useCart, useRole
  client/src/i18n/                en.json, bn.json
  client/src/styles/              index.css
  client/data/demo/               seed JSON files
  client/tests/                   unit, service, e2e
  client/tailwind.config.js
  client/vite.config.js
  client/.env.example             VITE_DATA_MODE=demo
  server/src/routes/
  server/src/controllers/
  server/src/services/
  server/src/middleware/
  server/src/config/
  server/prisma/
  docs/
  .github/copilot-instructions.md
  package.json
  README.md
```

All work goes in client/ until Phase 2. The frontend reaches data only through client/src/services; the server folder stays empty.

## 4. Phase 2: real backend (later, after the competition)
| Layer | Choice |
|---|---|
| Runtime | Node 20 LTS with Express (plain JavaScript, ES modules) |
| Database | PostgreSQL 16 |
| ORM | Prisma with migrations |
| Auth | Phone OTP plus JWT access token and refresh cookie |
| Validation | Zod (reuse the frontend schemas) |
| Security | Helmet, rate limiting, CORS allow-list |
| API tests | Vitest and Supertest |
| Local dev | Docker Compose (Postgres) |
| Deploy | Client on a static host; API and Postgres on a managed host |

Keep the frontend in `client/` and implement the API in `server/` at that point. The services layer in `client/src/` then calls `/api/v1/*` instead of localStorage.

## 5. Environment variables
```
VITE_DATA_MODE=demo          # demo; live is unavailable until Phase 2
VITE_API_URL=                # reserved for the Phase 2 API client
VITE_DEFAULT_LANG=en
```

## 6. Conventions
- Components: `PascalCase.jsx`. Hooks: `useThing.js`. Services: `thingService.js`.
- Money is stored as integer BDT (no decimals).
- Dates stored as ISO strings.
- Statuses are constants from `client/src/lib/constants.js`, never raw strings in components.
- Every service function has a JSDoc block describing inputs and result.
- Demo passwords exist only in mock seed data. Never reuse them for real accounts.

## 7. Starter commands
```bash
npm install --prefix client
npm run dev
```
