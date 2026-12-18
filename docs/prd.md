# Punorbunon Web App: Product Requirements Document (Demo-First MVP)

Owner: Istiaq Ahsan Romi · Team NexRoot · Version 1.1 (demo-first, email + password login, plain JavaScript)

## 1. Overview
Punorbunon ("Old Clothes, New Careers") is one responsive web app that connects donors, women makers, trainers, delivery agents and buyers around reused fabric. Donated clothes and factory offcuts become handmade products, made by trained women who are paid per approved piece and named on every product.

Version 1 runs **entirely on demo mock data** so the full chain, from donation to delivered product, can be shown at the competition. The same UI later switches to a real backend by replacing the service layer, not the screens.

## 2. Goals
1. Demonstrate the full eight-step loop on demo data: collect, sort and supply, train, make, quality check, pay, sell, feedback.
2. Every number shown (BDT 900 split, pieces, makers, kg reused) is computed from data, never typed in.
3. Demo data is replaceable by real data through the service layer, with no screen rewrites.
4. Track the decision gate: fewer than 150 pieces sold by month 12 triggers a redesign.

**Success test:** a reviewer logs in as each of the five roles, completes one donation-to-delivery journey in under 10 minutes, and sees the admin dashboard update.

## 3. Scope
**In scope (MVP, demo data):** public storefront, customer accounts, cart and mock checkout, donation form with pickup slot, sorting and material log, maker workspace, trainer workspace, delivery workspace, admin console, mock payments and notifications, demo banner and role switcher.

**Out of scope for v1:** native apps, real bKash/Nagad calls, real SMS, real backend and database, B2B, QR traceability, multi-city, AI features, automated pricing.

## 4. Roles and demo logins
| Role | Email | Password | Lands on |
|---|---|---|---|
| Admin | admin@punorbunon.demo | demo1234 | /admin |
| Trainer | trainer@punorbunon.demo | demo1234 | /trainer |
| Seller (maker) | maker@punorbunon.demo | demo1234 | /seller |
| Delivery | delivery@punorbunon.demo | demo1234 | /delivery |
| Customer | customer@punorbunon.demo | demo1234 | / |

Rules:
- One account holds one role. A donor is a customer who uses the donation form.
- Guests can browse and donate (with a phone number).
- Sellers, trainers and delivery agents are created by admin. Customers self-register.
- A seller sees only her own pieces and earnings. A trainer sees only makers in her cohorts.
- Every approval, payout and status change is written to an audit log (user, time, old value, new value).
- Demo mode shows a visible "Demo data" banner and a role switcher.
- Login goes through `authService`. Phone OTP can replace email + password later without touching screens.

### Permission matrix
| Capability | Guest | Customer | Seller | Trainer | Delivery | Admin |
|---|---|---|---|---|---|---|
| Browse shop, makers, impact | Yes | Yes | Yes | Yes | Yes | Yes |
| Cart, checkout, own orders, reviews | No | Yes | No | No | No | View all |
| Submit donation | Yes | Yes | No | No | No | Create on behalf |
| Own donation status and impact | No | Yes | No | No | No | View all |
| Receive bundles and briefs | No | No | Own | View | No | Assign |
| Create and submit pieces | No | No | Own | No | No | View |
| Approve or reject pieces | No | No | No | Own cohort | No | Override |
| Run training, grade skills | No | No | Attend | Yes | No | View |
| Own earnings and payouts | No | No | Own | No | No | All |
| Pickup and delivery tasks | No | No | No | No | Own | Assign |
| Manage products, prices, stock | No | No | Propose | Propose | No | Yes |
| Run payouts, refunds, users | No | No | No | No | No | Yes |
| KPI dashboard and exports | No | No | No | No | No | Yes |

In demo mode, permissions are enforced by route guards and by `services/*` checking the current user's role. Later the real API enforces the same rules.

## 5. Route map (P0 = demo, P1 = pilot, P2 = later)
**Public:** `/` (P0), `/shop` (P0), `/shop/:slug` (P0), `/makers` and `/makers/:id` (P0), `/donate` (P0), `/donations/:id` (public tracking link), `/login` and `/register` (P0), `/impact` (P1), `/about`, `/how-it-works`, `/contact` (P1)

**Customer (`/account`):** `/cart`, `/checkout` (P0), `/account/orders`, `/account/orders/:id` (P0), `/account/donations`, `/account/donations/:id` (P0), `/account/wishlist`, `/account/profile` (P1), `/account/vouchers` (P2)

**Seller (`/seller`):** `/seller` dashboard, `/seller/bundles`, `/seller/briefs`, `/seller/pieces`, `/seller/pieces/new`, `/seller/pieces/:id`, `/seller/earnings` (all P0), `/seller/training`, `/seller/profile` (P1)

**Trainer (`/trainer`):** `/trainer`, `/trainer/review`, `/trainer/review/:pieceId` (P0), `/trainer/cohorts`, `/trainer/cohorts/:id`, `/trainer/sessions` (P1), `/trainer/briefs` (P2)

**Delivery (`/delivery`):** `/delivery`, `/delivery/pickups/:id`, `/delivery/orders/:id` (P0), `/delivery/history` (P1)

**Admin (`/admin`):** `/admin`, `/admin/donations`, `/admin/donations/:id`, `/admin/sorting`, `/admin/users`, `/admin/products`, `/admin/products/:id`, `/admin/orders`, `/admin/orders/:id`, `/admin/payouts` (all P0), `/admin/settings`, `/admin/reports`, `/admin/audit` (P1)

## 6. The eight-step loop
1. **Collect.** Donor submits form (name, phone, area, items, pickup day). Admin confirms and assigns an agent. Agent picks up, weighs, photographs. Factory offcuts enter the same way, tagged `source = factory`.
2. **Sort and supply.** Admin weighs and grades fabric, writes a material-log line, creates a coded bundle assigned to one maker.
3. **Train.** Trainer runs the sample check and sessions. Admin creates the seller account once the maker passes. Skill grade recorded at start and end.
4. **Make.** Maker receives a bundle and an approved brief, makes the piece, submits it with photos and a price proposal.
5. **Quality check.** Trainer applies the checklist. Pass: `approved`. Fail: `remake` with a note (loop to step 4).
6. **Pay maker.** On approval an earning line is created, before the piece sells. Admin runs the payout (mocked).
7. **Sell online.** Admin publishes the approved piece. Customer buys with mock bKash, mock Nagad or COD. Delivery agent delivers and records COD cash.
8. **Feedback.** Customer reviews and can reorder. Admin reviews KPIs monthly.

See `state-machine.md` for every status and transition.

## 7. Price and pay rules (configurable in `/admin/settings`)
- Maker pay = 50% of price.
- Non-maker variable cost = fixed BDT 150 per piece (packaging and fees 60, marketing 90).
- Contribution = price − maker pay − 150.
- Example BDT 900: maker 450, packaging and fees 60, marketing 90, contribution 300 (33.3%).
- BDT 150 scrunchie: maker 75, contribution −75, so the admin product screen **warns on negative contribution**.
- The split is snapshotted onto each order item at sale time.
- Earnings are created at approval. Payout runs weekly by default.
- Products can be marked `preorder`.

**Test price points:** 150, 400, 600, 900, 1500 give contribution −75, 50, 150, 300, 600.

## 8. Feature requirements
**A. Accounts**
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| A1 | Email + password demo login | P0 | Valid credentials sign in; wrong ones show an error |
| A2 | Role-based route guards | P0 | Seller opening /admin is redirected |
| A3 | Demo role switcher and banner | P0 | Switch among 5 roles in one click; banner reads "Demo data" |
| A4 | Admin creates seller, trainer, delivery accounts | P0 | New user can sign in with the assigned role |
| A5 | Profile, address book, Bangla language | P1 | Bangla renders on all P0 screens |

**B. Storefront and checkout**
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| B1 | Home, category tiles, featured products | P0 | Matches design at 360 px and 1280 px |
| B2 | Product list: filter, search, sort | P0 | Filters combine; empty state shown |
| B3 | Product page with maker name and story | P0 | Maker name links to profile |
| B4 | Maker directory and profile | P0 | Shows approved pieces only |
| B5 | Cart, address, delivery area, totals | P0 | Totals recompute on quantity change |
| B6 | Mock bKash, mock Nagad, COD | P0 | Mock gateway returns success or failure on demand |
| B7 | Order tracking timeline | P0 | Timeline updates when agent changes status |
| B8 | Reviews after delivery | P1 | Only buyers can review |
| B9 | Preorder products | P1 | Shows expected date; counted in KPI |

**C. Donation and material**
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| C1 | Donation form | P0 | Submit creates a donation in `submitted` |
| C2 | Admin queue: confirm, schedule, assign, reject | P0 | Donor sees each status change |
| C3 | Pickup confirmation: weight, photo, notes | P0 | Donation moves to `picked_up` with kg |
| C4 | Material log | P0 | Each line links to a donation and a bundle |
| C5 | Assign bundle to a maker | P0 | Maker sees it under bundles |
| C6 | Donor impact page | P1 | Shows pieces made from her donation |
| C7 | Factory partner intake with batch ID | P1 | Offcut batches reported separately |

**D. Maker workspace**
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| D1 | Dashboard: earnings, orders, rating, next pay day | P0 | Numbers equal sums of her earning lines |
| D2 | Bundles and briefs | P0 | Only her assigned items visible |
| D3 | Submit piece | P0 | Submit moves piece to `submitted` |
| D4 | See review result and remake notes | P0 | Rejected piece shows trainer note |
| D5 | Earnings ledger and payout history | P0 | Each line shows piece, rate, status |
| D6 | Public profile | P1 | Edits go live after admin approval |
| D7 | Training: sessions, grades | P1 | Start and end grade shown |

**E. Trainer, delivery, admin**
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| E1 | Review queue with checklist | P0 | Approval creates an earning line and makes piece listable |
| E2 | Cohorts, attendance, grades | P1 | Grade change history kept |
| E3 | Delivery task list by area | P0 | Agent sees only her own tasks |
| E4 | Status updates with photo, COD, failure reason | P0 | Failed delivery returns order to admin queue |
| E5 | KPI dashboard and gate indicator | P0 | Pieces sold vs 150 gate shown with month number |
| E6 | Product publishing with live price-split preview | P0 | Negative contribution shows a warning |
| E7 | Order management, assignment, refunds | P0 | Refund creates a reversal entry |
| E8 | Payout run | P0 | Paid lines cannot be edited |
| E9 | Settings: split rules, areas, pickup days | P1 | Change affects new records only |
| E10 | CSV exports | P1 | Opens in Excel with headers |
| E11 | Audit log viewer | P1 | Filter by user, object, date |

**F. Platform**
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| F1 | Notifications via a provider interface (console in demo) | P0 | Each status change triggers one message |
| F2 | Image upload with size limit (stored as data URL in demo) | P0 | Max 5 MB |
| F3 | Responsive, mobile-first | P0 | No horizontal scroll at 360 px |
| F4 | Seed and reset demo data | P0 | One button or command resets demo data |

## 9. Counters computed from data (never typed in)
- Pieces sold (all time and by month) against the 150-piece gate
- Kg of fabric received, and kg reused (approved pieces)
- Makers trained, makers who passed the sample check, active makers
- Paid preorders (target 30+) and makers passing sample check (target 10)
- Maker earnings per month, and contribution per piece

## 10. Demo data
All names, phones and addresses are fictional. Dates are relative to the day of seeding. Seeding is deterministic.

| Entity | Count | Coverage |
|---|---|---|
| Admin | 1 | |
| Trainers | 2 | One with a full cohort, one with none |
| Delivery agents | 3 | Different areas |
| Makers | 12 | 8 active, 2 sample_passed, 2 applicant |
| Customers | 30 | 10 with orders, 6 with donations |
| Donations | 25 | At least 3 in every status, 5 factory batches |
| Material lines / bundles | 30 / 15 | 2 to 40 kg, grades A, B, C |
| Pieces | 60 | At least 5 in every status, 4 remake with notes |
| Products | 40 | 5 categories, 6 preorders, 3 out of stock, BDT 150 to 1,500 |
| Orders | 40 | Every status, mixed payments, 5 COD |
| Reviews | 15 | Ratings 3 to 5 |

**Catalogue:** Bags, Apparel, Home Decor, Accessories, Gifts. Samples: Patchwork Tote Bag (850), Upcycled Kurti (1,200), Patchwork Cushion (750), Fabric Scrunchie (150, deliberately negative contribution), Drawstring Bucket Bag (650).

### Five scripted journeys
1. Guest donates; admin schedules; agent picks up and weighs; admin logs and bundles; donor sees status.
2. Maker submits a piece; trainer rejects with a note; maker remakes; trainer approves; earning line appears.
3. Admin publishes the piece with the live price-split preview; customer buys by mock bKash.
4. Delivery agent delivers; customer sees the timeline change.
5. Admin runs the weekly payout; maker sees payment; admin counters update.

## 11. Non-functional requirements
- Mobile-first, 360 px to 1440 px, Chrome and Safari
- Pages load under 3 s on a mid-range phone
- English and Bangla (Unicode fonts)
- Keyboard navigation, input labels, contrast of at least 4.5:1
- Privacy: maker phone and address never shown publicly
- Money integrity: integer BDT, paid lines immutable, reversals as new lines
- Demo passwords are plain text in mock data only. Real accounts must use hashed passwords or OTP.

## 12. Milestones and KPIs
See `development-plan.md`.

| KPI | Target |
|---|---|
| Paid preorders | 30+ before tranche 2 |
| Makers passing sample check | 10 before tranche 2 |
| Pieces sold, Year 1 | 300 |
| Fabric reused, Year 1 | 500 kg |
| Maker extra income | About BDT 1,125 per month in Year 1 (estimate) |
| Decision gate | Fewer than 150 pieces by month 12 means redesign |

## 13. Open questions (defaults used)
| # | Question | Default |
|---|---|---|
| 1 | "Paid on approval" vs "weekly pay day" | Earning at approval, paid in a weekly batch |
| 2 | Unsold stock cost when paying before sale | Not modelled; app tracks unsold approved pieces |
| 3 | Material fee for makers | Not built |
| 4 | Who sets retail price | Maker proposes, admin sets |
| 5 | Own agents or couriers | Own agents; delivery fee is a setting |
| 6 | Is trainer also the approving mentor | Yes, one role |
| 7 | Who sorts fabric | Admin in v1 |
| 8 | When does the 3 months start | Assumed now |
| 9 | Makers comfortable with phone and login | Admin can enter on their behalf (P1) |
| 10 | Business licence for bKash/Nagad | Assumed yes; payments stay mocked |
| 11 | Discount "was" prices in the UI | Decide: real compare-at price field, or remove badges |

## 14. Risks
| Risk | Mitigation |
|---|---|
| Scope creep | Fixed P0 to P2; P1 starts only after P0 journeys pass |
| Demo mistaken for real results | Visible demo banner; no KPI shown as real in demo mode |
| Real payments slower than planned | COD and manual payout entry work from day one |
| Maker data privacy | Minimal public profile, consent record |
| Single developer dependency | Short README per module, clear service layer |
