export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  SELLER: 'seller',
  TRAINER: 'trainer',
  DELIVERY: 'delivery',
  ADMIN: 'admin',
});

export const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
  DISABLED: 'disabled',
});

export const MAKER_PROFILE_STATUS = Object.freeze({
  APPLICANT: 'applicant',
  SAMPLE_PASSED: 'sample_passed',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
});

export const DONATION_STATUS = Object.freeze({
  SUBMITTED: 'submitted',
  SCHEDULED: 'scheduled',
  PICKED_UP: 'picked_up',
  SORTED: 'sorted',
  ASSIGNED: 'assigned',
  REJECTED: 'rejected',
});

export const BUNDLE_STATUS = Object.freeze({
  CREATED: 'created',
  WITH_MAKER: 'with_maker',
  CONSUMED: 'consumed',
});

export const DESIGN_BRIEF_STATUS = Object.freeze({
  DRAFT: 'draft',
  APPROVED: 'approved',
});

export const PIECE_STATUS = Object.freeze({
  BRIEFED: 'briefed',
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REMAKE: 'remake',
  LISTED: 'listed',
  SOLD: 'sold',
});

export const PIECE_REVIEW_CHECKS = Object.freeze([
  'stitching',
  'finish',
  'materialUse',
  'matchesBrief',
]);

export const PIECE_SUBMISSION_STEPS = Object.freeze([
  'selection',
  'photos',
  'details',
  'review',
]);
export const MIN_PIECE_PRICE_BDT = 1;
export const INTEGER_BDT_STEP = 1;
export const MIN_PRODUCT_STOCK = 0;
export const MIN_COD_AMOUNT_BDT = 0;

export const ORDER_STATUS = Object.freeze({
  PLACED: 'placed',
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  RETURNED: 'returned',
});

export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});

export const PAYMENT_METHOD = Object.freeze({
  BKASH: 'bkash',
  NAGAD: 'nagad',
  COD: 'cod',
});

export const TASK_STATUS = Object.freeze({
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
  FAILED: 'failed',
});

export const FABRIC_GRADES = Object.freeze(['A', 'B', 'C']);
export const MIN_DONATION_BAGS = 1;
export const MATERIAL_WEIGHT_STEP_KG = 0.1;
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_PICKUP_PHOTO_BYTES = MAX_IMAGE_UPLOAD_BYTES;
export const MAX_PIECE_PHOTO_BYTES = MAX_IMAGE_UPLOAD_BYTES;

export const EARNING_STATUS = Object.freeze({
  ACCRUED: 'accrued',
  APPROVED: 'approved',
  PAID: 'paid',
  HELD: 'held',
});

export const PAYOUT_STATUS = Object.freeze({
  DRAFT: 'draft',
  APPROVED: 'approved',
  PAID: 'paid',
});

export const NOTIFICATION_CHANNEL = Object.freeze({
  CONSOLE: 'console',
  IN_APP: 'in_app',
  SMS: 'sms',
  EMAIL: 'email',
});

export const NOTIFICATION_STATUS = Object.freeze({
  QUEUED: 'queued',
  SENT: 'sent',
});

export const STATUSES = Object.freeze({
  user: USER_STATUS,
  makerProfile: MAKER_PROFILE_STATUS,
  donation: DONATION_STATUS,
  bundle: BUNDLE_STATUS,
  designBrief: DESIGN_BRIEF_STATUS,
  piece: PIECE_STATUS,
  order: ORDER_STATUS,
  payment: PAYMENT_STATUS,
  task: TASK_STATUS,
  earning: EARNING_STATUS,
  payout: PAYOUT_STATUS,
  notificationChannel: NOTIFICATION_CHANNEL,
  notification: NOTIFICATION_STATUS,
});
