# Punorbunon Development Plan

Approach: **frontend first, plain JavaScript/JSX, demo mock data behind a service layer**, built in small steps. After each step we run it, check it, and confirm before moving on.

## 0. Definition of done for the demo
- Five demo logins land on their own home routes.
- All five scripted journeys pass in under 10 minutes.
- Admin dashboard updates from those journeys.
- Works at 360 px and 1280 px.
- Deployed to a public link, with a Reset Demo button.

## 1. Phases and steps

### Phase A: Foundation
| Step | Work | Exit check |
|---|---|---|
| A1 | Vite + React (JS) + Tailwind + React Router; design tokens in `tailwind.config.js`; folder structure | App runs; tokens applied; empty routes render |
| A2 | UI kit: Button, Card, StatCard, StatusChip, DataTable, FormField, Modal, Toast, EmptyState | Preview page shows every component |
| A3 | Constants, state-machine tables, `priceSplit.js`, formatters | Unit tests for 5 price points pass (contribution -75, 50, 150, 300, 600) |
| A4 | Mock `db.js`, seed files, `seed()` and `resetDemo()` | Reset restores identical data every time |

### Phase B: Auth and shell
| Step | Work | Exit check |
|---|---|---|
| B1 | `authService` with email + password; AuthContext; login page with demo account box | Five demo logins work; wrong password shows an error |
| B2 | Route guards, role layouts (public, account, seller, trainer, delivery, admin) | Seller opening /admin is redirected |
| B3 | DemoBanner and RoleSwitcher | One click switches among the five roles |

### Phase C: Storefront
| Step | Work | Exit check |
|---|---|---|
| C1 | Home page, category tiles, featured products, impact counters (from data) | Matches design at 360 and 1280 px |
| C2 | Shop list with filters, search, sort; product page | Filters combine; empty state works |
| C3 | Maker directory and profile | Shows approved pieces only |
| C4 | Cart, checkout, mock bKash, mock Nagad, COD; order tracking timeline | Order placed with price split snapshot |

### Phase D: Donation and material flow (Journey 1)
| Step | Work | Exit check |
|---|---|---|
| D1 | Donation form (guest and customer), donor status page | Submit creates `submitted` donation |
| D2 | Admin donation queue: confirm, schedule, assign agent, reject | Donor sees each status change |
| D3 | Delivery pickup screen: weight, photo, notes | Donation moves to `picked_up` |
| D4 | Admin sorting: material lines, bundle codes, assign to maker | Maker sees the bundle |

**Journey 1 passes.**

### Phase E: Maker and trainer flow (Journey 2)
| Step | Work | Exit check |
|---|---|---|
| E1 | Seller dashboard, bundles, briefs | Only her own data visible |
| E2 | Piece submission (stepper, photos, price proposal) | Piece moves to `submitted` |
| E3 | Trainer review queue, checklist, approve or reject with note | Reject sends piece to `remake` with note |
| E4 | Earning line created on approval; earnings ledger | Dashboard numbers equal sum of lines |

**Journey 2 passes.**

### Phase F: Selling, delivery and money (Journeys 3, 4, 5)
| Step | Work | Exit check |
|---|---|---|
| F1 | Admin product publishing with live price-split preview and negative-contribution warning | Scrunchie shows warning |
| F2 | Admin orders: confirm, assign agent, refunds | Refund creates a reversal entry |
| F3 | Delivery task screens: status, COD amount, failure reason | Customer timeline updates |
| F4 | Admin payouts: batch, approve, mark paid | Paid lines cannot be edited |
| F5 | Admin KPI dashboard and gate indicator | Counters update after journeys |

**Journeys 3, 4 and 5 pass.**

### Phase G: Polish and release
| Step | Work | Exit check |
|---|---|---|
| G1 | Bangla translations (`bn.json`), fonts, number formats | Bangla renders on all P0 screens |
| G2 | Accessibility pass, loading and empty states, error messages | Keyboard navigation works; no horizontal scroll at 360 px |
| G3 | Admin settings, audit log viewer, CSV export (P1 items if time allows) | Optional |
| G4 | Tests: price split, state transitions, role guards, five Playwright journeys | All pass |
| G5 | Deploy (Vercel or Netlify), README, 5-minute demo script | Public link works; reset button works |

## 2. Timeline (six two-week sprints, matches the PRD)
| Sprint | Weeks | Phases | Deliverable |
|---|---|---|---|
| 1 | 1-2 | A, B | Foundation, mock data, auth, shell |
| 2 | 3-4 | C | Storefront and cart |
| 3 | 5-6 | D | Donation flow, Journey 1 |
| 4 | 7-8 | E | Maker and trainer flow, Journey 2 |
| 5 | 9-10 | F | Checkout, delivery, payouts, KPIs, Journeys 3-5 |
| 6 | 11-12 | G | Bangla, polish, tests, deploy, demo script |

**Competition shortcut:** if the deadline is closer than 12 weeks, build in this order and stop when time runs out: B (auth) -> C1-C2 (shop) -> D (donation) -> E (maker and trainer) -> F1/F5 (publish and KPIs). Skip Bangla, audit viewer and CSV until last.

## 3. Priorities
- **P0** = needed for the demo. Build all of it first.
- **P1** = needed for the real pilot. Start only after all five journeys pass.
- **P2** = later (wishlist, vouchers, PWA, trainer briefs).

## 4. After the competition (real-data phase)
| Step | Work |
|---|---|
| R1 | Build Express + PostgreSQL + Prisma backend (plain JS); migrations from `database-schema.md` |
| R2 | Implement `services/` against `/api/v1`; set `VITE_DATA_MODE=live` |
| R3 | Replace email + password with phone OTP; hash any passwords; encrypt payout accounts |
| R4 | Live database starts empty except settings and staff; import real categories and areas from CSV |
| R5 | Switch providers one at a time: storage, SMS, payments, payouts |
| R6 | Dry run with a few real donors and one real maker |
| R7 | Pilot with the first 10 makers in the Chattogram area; review KPIs against the 150-piece gate |

Never copy demo rows into the live database.

## 5. Risks and handling
| Risk | Handling |
|---|---|
| Too much scope before the competition | Fixed P0/P1/P2; the shortcut order above |
| Business rules scattered in components | Rules only in `services/` and `lib/`; tests on them |
| Demo mistaken for real results | Banner on every page; counters labelled demo |
| Mock data shape differs from the future API | Services return API-shaped results from day one |
| Solo-developer bottleneck | Small steps, README per module, tests on core rules |

## 6. Working method for each step
1. Read the step goal and exit check.
2. Build it (code shared in small pieces).
3. Run it and test the exit check.
4. Fix, then confirm before the next step.
5. Commit with a clear message (e.g. `feat: add donation form`).

## 7. First action
**Step A1:** create the Vite project, install Tailwind and React Router, paste the tokens from `design-tokens.md`, and set up the folder structure from `stack.md`.
