# Punorbunon Database Schema

Two forms of the same schema:
1. **Demo (now):** collections stored in `localStorage` under one key (`punorbunon_db_v3`), same field names as the tables below.
2. **Live (later):** PostgreSQL 16 through Prisma, section 5.

Rules for both:
- Every record has `id` (UUID), `createdAt`, `updatedAt` (ISO strings in demo).
- Money is **integer BDT**. No decimals.
- The price split is **copied onto each order item** at sale time, so settings changes never rewrite history.
- Statuses are the exact values in `state-machine.md`.
- Derived numbers are computed by queries, never stored.

## 1. Entity overview
```mermaid
erDiagram
    users ||--o| maker_profiles : has
    users ||--o{ addresses : has
    users ||--o{ orders : places
    users ||--o{ donations : donates
    cohorts ||--o{ cohort_members : has
    maker_profiles ||--o{ cohort_members : joins
    cohorts ||--o{ training_sessions : runs
    training_sessions ||--o{ attendance : records
    donations ||--o{ material_lines : produces
    bundles ||--o{ material_lines : groups
    maker_profiles ||--o{ bundles : receives
    maker_profiles ||--o{ pieces : makes
    bundles ||--o{ pieces : supplies
    design_briefs ||--o{ pieces : guides
    pieces ||--o| products : listed_as
    categories ||--o{ products : contains
    products ||--o{ product_images : has
    orders ||--o{ order_items : contains
    products ||--o{ order_items : sold_in
    order_items ||--o| reviews : gets
    maker_profiles ||--o{ earnings : earns
    pieces ||--o| earnings : triggers
    payouts ||--o{ earnings : groups
    users ||--o{ tasks : assigned
```

## 2. Tables

### users
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| role | enum | customer, seller, trainer, delivery, admin |
| email | string, unique | Demo login |
| password | string | **Demo only, plain text in mock seed.** Live uses `passwordHash` or OTP |
| phone | string, unique, nullable | Reserved test pattern in demo, e.g. 01700-000001 |
| name | string | |
| language | enum | en, bn |
| status | enum | active, disabled |

### addresses
`userId`, `line`, `area`, `city`, `isDefault`

### maker_profiles
| Field | Type | Notes |
|---|---|---|
| userId | uuid | One per seller |
| displayName | string | Public |
| story | text | Public |
| photoUrl | string | Public; consent recorded |
| consentRecordedAt | datetime | Written consent for public profile |
| status | enum | applicant, sample_passed, active, inactive |
| cohortId | uuid, nullable | |
| payoutMethod | enum | bkash, nagad |
| payoutAccount | string | Encrypted at rest in live |
| skillStart, skillEnd | int, nullable | Skill grade at start and end |

### cohorts, cohort_members
- cohorts: `trainerId`, `name`, `startDate`
- cohort_members: `cohortId`, `makerId`

### training_sessions, attendance
- training_sessions: `cohortId`, `date`, `topic`, `materials`
- attendance: `sessionId`, `makerId`, `present`

### donations
| Field | Type | Notes |
|---|---|---|
| donorUserId | uuid, nullable | Guests allowed |
| name, phone | string | |
| area, address | string | |
| itemTypes | string[] | |
| estBags | int | |
| pickupDate, slot | date, string | |
| source | enum | household, factory |
| batchId | string, nullable | Factory batch |
| status | enum | submitted, scheduled, picked_up, sorted, assigned, rejected |
| rejectReason | string, nullable | |
| agentId | uuid, nullable | |
| weightKg | number, nullable | Set at pickup |
| photoUrl | string, nullable | |
| pickupNotes | string, nullable | Delivery agent notes recorded at pickup |

### material_lines
`donationId`, `fabricType`, `grade` (A, B, C), `kg`, `bundleId`

### bundles
`code` (unique, printed tag), `makerId`, `totalKg`, `usedKg`, `status` (created, with_maker, consumed)

### design_briefs
`title`, `category`, `spec`, `status` (draft, approved). Makers see approved briefs only.

### pieces
| Field | Type | Notes |
|---|---|---|
| makerId, bundleId, briefId | uuid | |
| title, story | string, text | |
| materials | string | |
| kgUsed | number | |
| photos | string[] | |
| proposedPrice | int | Maker proposes |
| status | enum | briefed, in_progress, submitted, approved, remake, listed, sold |
| proposedKgUsed | number | Submitted material amount, reserved until approval |
| reviewChecklist | object, nullable | Trainer checks for stitching, finish, material use, and brief match |
| reviewedBy | uuid, nullable | Trainer |
| reviewNote | string, nullable | Required on reject |
| reviewHistory | array | Append-only review decisions and notes |
| reviewedAt | datetime, nullable | |

### categories, products, product_images
- categories: `name`, `slug`, `icon` (Bags, Apparel, Home Decor, Accessories, Gifts)
- products: `pieceId`, `slug`, `categoryId`, `price`, `stock`, `isPreorder`, `expectedDate`, `publishedAt`
- product_images: `productId`, `url`, `sort`

### orders
| Field | Type | Notes |
|---|---|---|
| customerId | uuid | |
| status | enum | placed, confirmed, packed, out_for_delivery, delivered, failed, cancelled, returned |
| subtotal, deliveryFee, total | int | |
| paymentMethod | enum | bkash, nagad, cod |
| paymentStatus | enum | pending, paid, failed, refunded |
| addressSnapshot | object | Copied at order time |
| agentId | uuid, nullable | |

### order_items
`orderId`, `productId`, `qty`, `unitPrice`, **`makerPay`, `packagingFees`, `marketing`, `contribution`** (split snapshot, per unit)

### tasks
`type` (pickup, delivery), `refId`, `agentId`, `status` (assigned, in_progress, done, failed), `codAmount`, `proofPhotoUrl`, `failureReason`

### earnings
`makerId`, `pieceId`, `amount`, `status` (accrued, approved, paid, held), `payoutId`, `kind` (earning, reversal). Created at piece approval. Paid lines are immutable. Refunds and returns append a negative reversal line with `orderId`, `orderItemId`, and `reversalOf`; they never edit the original earning.

### payouts
`makerId`, `amount`, `method`, `reference`, `status` (draft, approved, paid), `paidAt`

### reviews
`orderItemId`, `rating` (1 to 5), `text`. Buyer only.

### contact_messages
`name`, `contact` (phone or email), `subject`, `message`, `isRead`. Contact form messages are stored only in the demo database; they are not sent externally.

### notifications
`userId`, `channel` (console, in_app, sms, email), `template`, `payload`, `status` (queued, sent). Written even in demo.

### settings
`key`, `value` (JSON). Default keys:
```json
{
  "split": { "makerSharePct": 50, "packagingFees": 60, "marketing": 90, "priceFloorWarning": true },
  "areas": ["Agrabad", "Halishahar", "GEC Circle", "Pahartali"],
  "pickupDays": ["Sat", "Mon", "Wed"],
  "deliveryFee": 80,
  "paymentMode": "mock",
  "payoutCadence": "weekly",
  "gate": { "piecesTarget": 150, "monthNumber": 12 },
  "targets": { "paidPreorders": 30, "makersPassed": 10 }
}
```
(Area names and the delivery fee are placeholders. Replace with your real values.)

### audit_logs (append only)
`userId`, `objectType`, `objectId`, `action`, `oldValue`, `newValue`

## 3. Derived numbers (queries)
| Number | Rule |
|---|---|
| Kg received | sum of `material_lines.kg` |
| Kg reused | sum of `pieces.kgUsed` where status is approved, listed or sold |
| Pieces sold | sum of `order_items.qty` where order status is `delivered` |
| Gate status | pieces sold within first 12 months vs 150 |
| Paid preorders | orders with a preorder product and `paymentStatus = paid` |
| Makers passed | `maker_profiles.status` in sample_passed, active, inactive |
| Maker earnings per month | sum of `earnings.amount` by month for the maker |
| Contribution per piece | sum of `order_items.contribution` |
| Revenue | sum of `orders.total` where `paymentStatus = paid` (refunded orders excluded) |

## 4. Mock store (demo)
```js
// providers/mock/db.js (shape)
{
  version: 3,
  users: [], addresses: [], makerProfiles: [], cohorts: [], cohortMembers: [],
  trainingSessions: [], attendance: [], donations: [], materialLines: [],
  bundles: [], designBriefs: [], pieces: [], categories: [], products: [],
  productImages: [], orders: [], orderItems: [], tasks: [], earnings: [],
  payouts: [], reviews: [], notifications: [], settings: {}, auditLogs: [],
  contactMessages: []
}
```
- Current localStorage key: `punorbunon_db_v3`. Older v1 and v2 stores are removed when the current database is accessed.
- `seed()` builds it from `data/demo/*.json` with a fixed random seed and dates relative to today. `contactMessages` starts empty.
- `resetDemo()` wipes and re-seeds.
- A `version` field lets future seeds migrate or clear old data.

## 5. Prisma schema (phase 2 reference)
```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { customer seller trainer delivery admin }
enum MakerStatus { applicant sample_passed active inactive }
enum DonationStatus { submitted scheduled picked_up sorted assigned rejected }
enum BundleStatus { created with_maker consumed }
enum PieceStatus { briefed in_progress submitted approved remake listed sold }
enum OrderStatus { placed confirmed packed out_for_delivery delivered failed cancelled returned }
enum PaymentStatus { pending paid failed refunded }
enum EarningStatus { accrued approved paid held }

model User {
  id        String   @id @default(uuid())
  role      Role
  email     String?  @unique
  phone     String?  @unique
  name      String
  language  String   @default("en")
  status    String   @default("active")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  maker     MakerProfile?
  orders    Order[]
  donations Donation[]
}

model MakerProfile {
  id             String      @id @default(uuid())
  userId         String      @unique
  user           User        @relation(fields: [userId], references: [id])
  displayName    String
  story          String
  photoUrl       String?
  status         MakerStatus @default(applicant)
  cohortId       String?
  payoutMethod   String?
  payoutAccount  String?
  skillStart     Int?
  skillEnd       Int?
  bundles        Bundle[]
  pieces         Piece[]
  earnings       Earning[]
}

model Donation {
  id          String         @id @default(uuid())
  donorUserId String?
  donor       User?          @relation(fields: [donorUserId], references: [id])
  name        String
  phone       String
  area        String
  address     String
  itemTypes   String[]
  estBags     Int
  pickupDate  DateTime
  slot        String?
  source      String         @default("household")
  status      DonationStatus @default(submitted)
  agentId     String?
  weightKg    Float?
  photoUrl    String?
  lines       MaterialLine[]
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
}

model Bundle {
  id      String         @id @default(uuid())
  code    String         @unique
  makerId String
  maker   MakerProfile   @relation(fields: [makerId], references: [id])
  totalKg Float
  status  BundleStatus   @default(created)
  lines   MaterialLine[]
  pieces  Piece[]
}

model MaterialLine {
  id         String   @id @default(uuid())
  donationId String
  donation   Donation @relation(fields: [donationId], references: [id])
  bundleId   String?
  bundle     Bundle?  @relation(fields: [bundleId], references: [id])
  fabricType String
  grade      String
  kg         Float
}

model Piece {
  id            String        @id @default(uuid())
  makerId       String
  maker         MakerProfile  @relation(fields: [makerId], references: [id])
  bundleId      String
  bundle        Bundle        @relation(fields: [bundleId], references: [id])
  title         String
  story         String
  kgUsed        Float
  proposedPrice Int
  status        PieceStatus   @default(briefed)
  reviewedBy    String?
  reviewNote    String?
  reviewedAt    DateTime?
  product       Product?
  earning       Earning?
}

model Product {
  id          String   @id @default(uuid())
  pieceId     String   @unique
  piece       Piece    @relation(fields: [pieceId], references: [id])
  slug        String   @unique
  price       Int
  stock       Int
  isPreorder  Boolean  @default(false)
  publishedAt DateTime?
  items       OrderItem[]
}

model Order {
  id            String        @id @default(uuid())
  customerId    String
  customer      User          @relation(fields: [customerId], references: [id])
  status        OrderStatus   @default(placed)
  subtotal      Int
  deliveryFee   Int
  total         Int
  paymentMethod String
  paymentStatus PaymentStatus @default(pending)
  items         OrderItem[]
}

model OrderItem {
  id            String  @id @default(uuid())
  orderId       String
  order         Order   @relation(fields: [orderId], references: [id])
  productId     String
  product       Product @relation(fields: [productId], references: [id])
  qty           Int
  unitPrice     Int
  makerPay      Int
  packagingFees Int
  marketing     Int
  contribution  Int
}

model Earning {
  id       String        @id @default(uuid())
  makerId  String
  maker    MakerProfile  @relation(fields: [makerId], references: [id])
  pieceId  String        @unique
  piece    Piece         @relation(fields: [pieceId], references: [id])
  amount   Int
  status   EarningStatus @default(accrued)
  payoutId String?
}
```
Remaining tables (cohorts, sessions, attendance, categories, tasks, payouts, reviews, notifications, settings, audit logs, addresses, design briefs) follow section 2 directly.
