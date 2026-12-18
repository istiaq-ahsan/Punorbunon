# Punorbunon State Machines

Every status change goes through a **named action** in a service (for example `donationService.schedule(id, ...)`), never a free edit of the `status` field. Each action:
1. Checks the caller's role.
2. Checks the current status (forbidden transitions throw an error).
3. Updates the record.
4. Writes an audit entry (user, time, old value, new value).
5. Creates follow-on records (earnings, tasks, notifications).
6. Runs as one unit: in demo, one function writing to the mock store; later, one DB transaction.

## 1. Donation
```mermaid
stateDiagram-v2
    [*] --> submitted
    submitted --> scheduled: admin schedules, assigns agent
    submitted --> rejected: admin rejects with reason
    scheduled --> picked_up: agent confirms weight + photo
    scheduled --> rejected: admin rejects with reason
    picked_up --> sorted: admin logs material lines
    sorted --> assigned: bundle assigned to a maker
    rejected --> [*]
    assigned --> [*]
```
| Action | From | To | Actor | Side effects |
|---|---|---|---|---|
| `submit` | (new) | submitted | Guest, Customer, Admin | Notify donor and admin |
| `schedule` | submitted | scheduled | Admin | Create pickup task for agent; notify donor |
| `reject` | submitted, scheduled | rejected | Admin | Reason required; notify donor |
| `confirmPickup` | scheduled | picked_up | Delivery | Record `weight_kg`, photo; complete pickup task |
| `markSorted` | picked_up | sorted | Admin | Needs at least one material line |
| `assign` | sorted | assigned | Admin | Bundle linked to a maker |

## 2. Bundle
```mermaid
stateDiagram-v2
    [*] --> created
    created --> with_maker: admin assigns to maker
    with_maker --> consumed: all kg used in approved pieces
    consumed --> [*]
```
| Action | From | To | Actor | Side effects |
|---|---|---|---|---|
| `create` | (new) | created | Admin | Generate bundle code; link material lines |
| `assign` | created | with_maker | Admin | Maker is notified; appears in `/seller/bundles` |
| `consume` | with_maker | consumed | System or Admin | When used kg reaches total kg |

## 3. Piece (core of the loop)
```mermaid
stateDiagram-v2
    [*] --> briefed
    briefed --> in_progress: maker starts
    in_progress --> submitted: maker submits
    submitted --> approved: trainer approves
    submitted --> remake: trainer rejects with note
    remake --> in_progress: maker restarts
    approved --> listed: admin publishes product
    listed --> sold: order item delivered
    sold --> [*]
```
| Action | From | To | Actor | Side effects |
|---|---|---|---|---|
| `start` | briefed | in_progress | Seller (own) | Bundle must be with this maker |
| `submit` | in_progress | submitted | Seller (own) | Needs photos, title, story, kg, proposed price; notify trainer |
| `approve` | submitted | approved | Trainer (own cohort), Admin override | **Create earning line (`accrued`)**; set `kg_used`; piece becomes listable; notify maker |
| `reject` | submitted | remake | Trainer, Admin override | Note required; notify maker |
| `restart` | remake | in_progress | Seller (own) | Keeps history of previous notes |
| `publish` | approved | listed | Admin | Creates product with price and stock; shows split preview |
| `markSold` | listed | sold | System | When stock reaches 0 or all units are delivered |

Note: a product with stock above 1 (repeat design) stays `listed` until stock runs out.

## 4. Order
```mermaid
stateDiagram-v2
    [*] --> placed
    placed --> confirmed: admin confirms or payment paid
    placed --> cancelled: customer or admin cancels
    confirmed --> packed: admin packs
    confirmed --> cancelled: admin cancels
    packed --> out_for_delivery: agent picks up
    out_for_delivery --> delivered: agent delivers
    out_for_delivery --> failed: agent reports failure
    failed --> confirmed: admin reassigns
    delivered --> returned: admin processes return
    cancelled --> [*]
    returned --> [*]
    delivered --> [*]
```
| Action | From | To | Actor | Side effects |
|---|---|---|---|---|
| `place` | (new) | placed | Customer | Snapshot price split on each order item; reduce stock; notify |
| `confirm` | placed | confirmed | Admin | Assign delivery agent; create delivery task |
| `pack` | confirmed | packed | Admin | |
| `dispatch` | packed | out_for_delivery | Delivery | |
| `deliver` | out_for_delivery | delivered | Delivery | Record COD amount; payment becomes `paid` for COD; counts toward pieces sold |
| `fail` | out_for_delivery | failed | Delivery | Reason required; returns to admin queue |
| `cancel` | placed, confirmed | cancelled | Customer (placed only), Admin | Restore stock; admin uses `refund` instead for a paid order |
| `refund` | placed, confirmed | cancelled | Admin (paid order) | Change payment to `refunded`; restore stock; append reversal entries from the order-item maker-pay snapshots |
| `return` | delivered | returned | Admin | Change payment to `refunded`; append reversal entries from the order-item maker-pay snapshots |

**Payment status** (separate field): `pending` → `paid` or `failed`; `paid` → `refunded`. Mock gateway returns success or failure on demand (a fixed test phone number fails).

## 5. Earning and payout
```mermaid
stateDiagram-v2
    [*] --> accrued
    accrued --> approved: admin includes in payout batch
    accrued --> held: admin holds
    held --> accrued: admin releases
    approved --> paid: admin marks paid with reference
    paid --> [*]
```
| Action | From | To | Actor | Side effects |
|---|---|---|---|---|
| `accrue` | (new) | accrued | System at piece approval | Amount = maker share of proposed or set price |
| `approve` | accrued | approved | Admin | Added to a payout batch |
| `hold` | accrued, approved | held | Admin | Reason required |
| `release` | held | accrued | Admin | |
| `pay` | approved | paid | Admin | Mock reference; line becomes **immutable**; notify maker |

Payout batch status: `draft` → `approved` → `paid`. A payout groups many earnings of one maker. Refunds never edit paid lines; they add reversal entries.

## 6. Delivery task
```mermaid
stateDiagram-v2
    [*] --> assigned
    assigned --> in_progress: agent starts
    in_progress --> done: confirmed with proof
    in_progress --> failed: failure reason
    failed --> assigned: admin reassigns
    done --> [*]
```
Types: `pickup` (reference: donation) and `delivery` (reference: order). Completing a task triggers `donation.confirmPickup` or `order.deliver`.

## 7. Maker profile
```mermaid
stateDiagram-v2
    [*] --> applicant
    applicant --> sample_passed: trainer passes sample check
    sample_passed --> active: admin creates seller account
    active --> inactive: admin deactivates
    inactive --> active: admin reactivates
```
Skill grade is recorded at start (`skill_start`) and end (`skill_end`) of training.

## 8. Forbidden transitions (must be tested)
- `submitted` donation cannot jump to `picked_up`.
- A piece cannot be `approved` unless `submitted`.
- A `paid` earning cannot be edited, held or deleted.
- A seller cannot approve her own piece.
- A trainer cannot approve a piece from outside her cohorts.
- A `delivered` order cannot be cancelled (only returned).

## 9. Full loop at a glance
```mermaid
flowchart LR
    A[Donation submitted] --> B[scheduled] --> C[picked_up] --> D[sorted] --> E[Bundle assigned]
    E --> F[Piece briefed] --> G[in_progress] --> H[submitted]
    H -->|reject| I[remake] --> G
    H -->|approve| J[approved + earning accrued]
    J --> K[listed] --> L[Order placed] --> M[delivered] --> N[sold + review]
    J --> O[Payout paid]
```
