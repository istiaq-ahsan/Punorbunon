# Punorbunon Design Guide

Visual tokens (colors, type, spacing) live in `design-tokens.md`. This file covers layout, components and screen behaviour.

## 1. Design principles
1. **Story first.** Every product shows who made it and what it was before. Maker name and story are never hidden.
2. **Warm and trustworthy.** Rounded cards, soft shadows, green for growth and amber for craft.
3. **Mobile first.** Design at 360 px, then enhance to 768 px and 1280 px. No horizontal scroll.
4. **Always say what is demo.** A banner on every page in demo mode.
5. **Simple for new online workers.** Large tap targets, short labels, icons with text, clear status chips, Bangla-ready spacing.
6. **Numbers come from data.** No hard-coded figures in the UI.

## 2. Layout
| Area | Layout |
|---|---|
| Public site | Top navbar (logo, Shop, Makers, Donate, Impact, cart icon, login), footer with links and contact |
| Customer account | Navbar plus left tabs (Orders, Donations, Profile) that collapse to a top scroll tabs on mobile |
| Seller, Trainer, Delivery | Compact top bar and **bottom tab bar on mobile**; sidebar on desktop |
| Admin | Fixed left sidebar on desktop; drawer menu on mobile; content in cards and tables |

Breakpoints: 360 (base), 768 (tablet), 1024 (desktop), 1280 (wide). Max content width 1200 px.

## 3. Global components
- **DemoBanner:** thin amber strip at top: "Demo data. Not real orders or payments." Always visible in demo mode.
- **RoleSwitcher:** floating button (bottom-right) opening a list of the five roles. One click switches the demo user and navigates to that role's home.
- **Navbar / Sidebar / BottomTabs**
- **Button:** primary (green), secondary (outline), accent (amber), danger (red), ghost. Sizes sm, md, lg. Loading and disabled states.
- **Card:** rounded, soft shadow, optional image, header, footer.
- **StatCard:** label, big number, small trend or note. Used on every dashboard.
- **StatusChip:** color-coded status label (see mapping below).
- **Timeline:** vertical list of status steps with time and actor (orders, donations, pieces).
- **DataTable:** sortable, paginated, empty state, mobile card fallback.
- **FormField:** label, input, hint, error text. Inputs at least 44 px high.
- **Modal / ConfirmDialog**
- **Toast:** success and error messages.
- **ImageUploader:** preview, 5 MB limit, converts to data URL in demo.
- **EmptyState:** icon, one sentence, one action.
- **ProductCard:** image, name, price, maker name, maker avatar, "Add to cart".
- **MakerCard:** photo, display name, short story, piece count.
- **PriceSplitPreview:** live breakdown (maker pay, packaging and fees, marketing, contribution) with a red warning when contribution is negative.

### Status chip colors
| Meaning | Statuses | Color |
|---|---|---|
| Neutral or new | submitted, placed, briefed, created, applicant | gray |
| In progress | scheduled, in_progress, confirmed, packed, with_maker, accrued | blue |
| Waiting or attention | out_for_delivery, remake, held, approved (earning) | amber |
| Done or good | picked_up, sorted, assigned, approved (piece), listed, delivered, paid, active | green |
| Problem | rejected, failed, cancelled, returned | red |

## 4. Key screens

### Home (`/`)
Hero with tagline "Old Clothes, New Careers" and two buttons (Shop, Donate). Category tiles (Bags, Apparel, Home Decor, Accessories, Gifts). Featured products grid. Impact counters strip (kg reused, makers trained, pieces sold) computed from data. "How it works" in eight icons.

### Shop and product
Filter bar (category, price range, maker), search, sort. Grid: 2 columns on mobile, 4 on desktop. Product page: gallery, price, maker block (avatar, name, story, link), fabric source ("Made from donated clothes, 1.2 kg"), stock or preorder date, add to cart. Reviews below.

### Donate (`/donate`)
Short form: name, phone, area, item types (checkboxes), estimated bags, pickup day (from areas and days in settings). On submit, show a confirmation card with a tracking link.

### Cart and checkout
Cart list with quantity controls and live totals. Checkout: address, delivery area, delivery fee, payment choice (mock bKash, mock Nagad, COD). Mock gateway modal with "Simulate success" and "Simulate failure" buttons for demos.

### Seller dashboard
StatCards (total earnings, this month, pending approval, rating). Next pay day. Cards for bundles and briefs. Pieces list with status chips. Earnings ledger table with piece, amount, status.

### Piece submission
Stepper: Choose bundle and brief, Photos, Details (title, story, materials, kg used), Proposed price (shows split preview). Review and submit.

### Trainer review
Queue list with photo thumbnails. Detail screen: large photos, maker note, checklist (stitching, finish, material use, matches brief), decision buttons, required note on reject.

### Delivery
Today's tasks grouped by area, each as a card with address, phone tap-to-call, type chip. Task detail with big action buttons, photo capture, COD amount field, failure reason.

### Admin dashboard
StatCards: pieces sold, kg reused, active makers, revenue. **Gate indicator:** progress bar of pieces sold against 150 with the month number, amber below the gate. Charts: sales by month, kg received vs reused. Queues: donations waiting, pieces waiting for review, orders to assign, payouts due.

### Admin product screen
Live price-split preview next to the price input. Red warning "Contribution is negative" if price is too low.

## 5. Interaction and content rules
- Loading: skeleton placeholders, never blank screens.
- Errors: plain language ("We could not place your order. Please try again.").
- Confirm before destructive or money actions (payout, refund, reject).
- Every action that changes status shows a toast and updates the timeline instantly.
- Currency format: `BDT 1,200` (English) and Bangla numerals when language is Bangla.
- Dates: relative in lists ("3 days ago"), full date in detail.

## 6. Accessibility
- Contrast at least 4.5:1 for text
- Visible focus ring on all interactive elements
- Labels on every input, `alt` text on images
- Keyboard navigable menus and dialogs
- Tap targets at least 44 x 44 px

## 7. Language
English first, Bangla second. All user-facing text goes through a translation helper (`t('key')`) from day one, so Bangla can be added without touching components. Use a font with Bangla support (see tokens).

## 8. Demo-mode behaviours
- Banner always visible
- Login page shows a "Demo accounts" box with one-click fill for each role
- Role switcher available
- "Reset demo data" button in admin settings
- Nothing sends real SMS, email or money. Notifications are logged to the console and shown in an in-app list.
