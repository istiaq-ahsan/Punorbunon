# Five-Minute Punorbunon Demo

All records and payments shown here are fictional. Use the `demo1234` password for each account. You can sign in through `/login` or use the floating RoleSwitcher to change roles.

## Before the timer

1. Sign in as Admin and open `/admin/settings`.
2. Choose **Reset demo data** and confirm. This restores the seed and clears the cart in this browser.
3. Have the five journeys' starting pages ready, and keep the demo banner visible. Do not use real contact details, photos, or payment accounts.

## Account quick reference

| Role | Login | Password | Home |
|---|---|---|---|
| Admin | `admin@punorbunon.demo` | `demo1234` | `/admin` |
| Trainer | `trainer@punorbunon.demo` | `demo1234` | `/trainer` |
| Maker / seller | `maker@punorbunon.demo` | `demo1234` | `/seller` |
| Delivery agent | `delivery@punorbunon.demo` | `demo1234` | `/delivery` |
| Customer | `customer@punorbunon.demo` | `demo1234` | `/` |
| Guest donor | No login | — | `/donate` |

## Timed walkthrough

### 0:00–0:20 — Introduce the demo

- Open `/` and point out the persistent demo-data banner.
- Briefly show the storefront and computed impact counters.
- Explain that all records are fictional and payment buttons only simulate a result.

### 0:20–1:20 — Journey 1: donate, collect, and sort

- As a guest, open `/donate`, submit a request with a fictional name, phone, area, pickup day, item type, and bag count. Open the tracking link from the confirmation.
- Sign in as Admin (`admin@punorbunon.demo`) and open `/admin/donations`. Open the new request and schedule it to a delivery agent.
- Sign in as Delivery (`delivery@punorbunon.demo`), open `/delivery`, and complete the pickup with a weight and demo photo.
- Return to Admin, open `/admin/sorting`, add a material line, mark it sorted, generate a bundle, and assign it to a maker.
- Reopen the donor tracking link and point out the status timeline.

### 1:20–2:20 — Journey 2: remake, approve, and accrue earnings

- Sign in as Maker (`maker@punorbunon.demo`), open `/seller/pieces/new`, choose an assigned bundle and approved brief, upload a demo photo, enter the piece details and proposed price, then submit.
- Sign in as Trainer (`trainer@punorbunon.demo`), open `/trainer/review`, add a specific remake note, and request a remake.
- Sign back in as Maker, restart the piece, update the details and photo, and resubmit.
- As Trainer, pass the checklist and approve the piece. As Maker, open `/seller/earnings` and show the new accrued line.

### 2:20–3:20 — Journey 3: publish and buy

- Sign in as Admin, open `/admin/products`, and publish an approved piece. Change the price or stock and point out the live price-split preview before publishing.
- Sign in as Customer (`customer@punorbunon.demo`), open `/shop`, add the published item to the cart, and continue through `/checkout`.
- Select mock bKash and choose **Simulate success**. Show the resulting order details and paid status.

### 3:20–4:05 — Journey 4: deliver and track

- As Admin, open `/admin/orders`, open the order from Journey 3, and mark it packed.
- Sign in as Delivery, open `/delivery`, open the order task, dispatch it, then reopen the task and mark it delivered.
- Sign back in as Customer and open `/account/orders`; show the delivered status and updated timeline.

### 4:05–4:50 — Journey 5: pay a maker

- Sign in as Admin and open `/admin/payouts`. Build draft batches, approve the batch for the demo Maker, choose **Mark paid**, and confirm.
- Sign in as Maker and open `/seller/earnings` to show the paid status.
- Return to Admin at `/admin` and point out the data-backed KPI cards and queues.

### 4:50–5:00 — Close

- Recap the loop from donated fabric through maker income, sale, delivery, and payout.
- Remind viewers that the site uses browser-local demo data and does not process real payments.

## Presenter notes

- Use the role names and links above if the role switcher is unavailable.
- A new browser may not contain previous journey state; complete the journey steps in order.
- Avoid resetting during the walkthrough because reset replaces the current demo records and empties the cart.
