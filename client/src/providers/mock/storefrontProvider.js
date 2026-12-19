import homeSteps from '../../../data/demo/home-steps.json';
import publicInfo from '../../../data/demo/public-info.json';
import {
  MAKER_PROFILE_STATUS,
  PIECE_STATUS,
} from '../../lib/constants.js';
import { readDb } from './db.js';
import { seed } from './seed.js';

const publicProductPieceStatuses = [PIECE_STATUS.LISTED, PIECE_STATUS.SOLD];
const publicMakerPieceStatuses = [PIECE_STATUS.APPROVED, PIECE_STATUS.LISTED];
function getDatabase() {
  return readDb() ?? seed();
}

function getMakerProfile(db, userId) {
  const profile = db.makerProfiles.find((entry) => entry.userId === userId);
  const user = db.users.find((entry) => entry.id === userId);
  if (!profile || !user) return null;

  return {
    id: user.id,
    name: profile.displayName,
    story: profile.story,
    photoUrl: profile.photoUrl,
  };
}

function getProductImages(db, productId, piece) {
  const images = db.productImages
    .filter((image) => image.productId === productId)
    .sort((first, second) => first.sort - second.sort)
    .map((image) => image.url);
  return images.length ? images : [...piece.photos];
}

function getProductReviews(db, productId) {
  const orderItemIds = new Set(
    db.orderItems
      .filter((item) => item.productId === productId)
      .map((item) => item.id),
  );
  return db.reviews
    .filter((review) => orderItemIds.has(review.orderItemId))
    .map(({ rating, text, createdAt }) => ({ rating, text, createdAt }));
}

function toPublicProduct(db, product) {
  const piece = db.pieces.find((entry) => entry.id === product.pieceId);
  if (!piece || !publicProductPieceStatuses.includes(piece.status)) return null;

  const maker = getMakerProfile(db, piece.makerId);
  const category = db.categories.find((entry) => entry.id === product.categoryId);
  if (!maker || !category) return null;

  return {
    id: product.id,
    pieceId: piece.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    price: product.price,
    stock: product.stock,
    isPreorder: product.isPreorder,
    expectedDate: product.expectedDate,
    publishedAt: product.publishedAt,
    category: { name: category.name, slug: category.slug, icon: category.icon },
    images: getProductImages(db, product.id, piece),
    maker,
    fabricKg: piece.kgUsed,
    materials: piece.materials,
    reviews: getProductReviews(db, product.id),
  };
}

function toPublicMaker(db, profile) {
  const maker = getMakerProfile(db, profile.userId);
  if (!maker) return null;

  const pieces = db.pieces
    .filter((piece) => (
      piece.makerId === profile.userId
      && publicMakerPieceStatuses.includes(piece.status)
    ))
    .map((piece) => {
      const product = db.products.find((entry) => entry.pieceId === piece.id);
      const category = product
        ? db.categories.find((entry) => entry.id === product.categoryId)
        : null;
      return {
        id: piece.id,
        slug: product?.publishedAt ? product.slug : null,
        name: product?.name ?? piece.title,
        description: piece.story,
        price: product?.price ?? piece.proposedPrice,
        stock: product?.stock ?? null,
        isPreorder: product?.isPreorder ?? false,
        expectedDate: product?.expectedDate ?? null,
        category: category
          ? { name: category.name, slug: category.slug, icon: category.icon }
          : null,
        images: product
          ? getProductImages(db, product.id, piece)
          : [...piece.photos],
        maker,
        fabricKg: piece.kgUsed,
        materials: piece.materials,
      };
    });

  return { ...maker, pieces };
}

/**
 * Load published products with public maker, category, image, and review data.
 * @returns {Promise<object[]>} Public catalogue products.
 */
export async function getProducts() {
  const db = getDatabase();
  return db.products
    .filter((product) => Boolean(product.publishedAt))
    .map((product) => toPublicProduct(db, product))
    .filter(Boolean);
}

/**
 * Load the available product categories.
 * @returns {Promise<object[]>} Public categories.
 */
export async function getCategories() {
  return getDatabase().categories.map(({ id, name, slug, icon }) => ({
    id,
    name,
    slug,
    icon,
  }));
}

/**
 * Load the translated step identifiers and decorative icons for the homepage.
 * @returns {Promise<object[]>} Home process steps.
 */
export async function getHomeSteps() {
  return homeSteps;
}

/**
 * Load translated public information page content identifiers.
 * @returns {Promise<object>} Public page step, role, SDG, team, and contact metadata.
 */
export async function getPublicInfo() {
  return publicInfo;
}

/**
 * Load active public makers and their approved or listed pieces.
 * @returns {Promise<object[]>} Public maker profiles without private contact data.
 */
export async function getMakers() {
  const db = getDatabase();
  return db.makerProfiles
    .filter((profile) => profile.status === MAKER_PROFILE_STATUS.ACTIVE)
    .map((profile) => toPublicMaker(db, profile))
    .filter((maker) => maker && maker.pieces.length > 0);
}

/**
 * Load one active public maker and only approved or listed pieces.
 * @param {string} id Maker user identifier.
 * @returns {Promise<object|null>} Public maker profile or null when unavailable.
 */
export async function getMaker(id) {
  const db = getDatabase();
  const profile = db.makerProfiles.find((entry) => (
    entry.userId === id && entry.status === MAKER_PROFILE_STATUS.ACTIVE
  ));
  if (!profile) return null;

  const maker = toPublicMaker(db, profile);
  return maker?.pieces.length ? maker : null;
}

/**
 * Load only the fields needed to calculate public impact counters.
 * @returns {Promise<object>} Piece, maker, and delivered-order KPI inputs.
 */
export async function getImpactData() {
  const db = getDatabase();
  return {
    pieces: db.pieces.map(({ status, kgUsed }) => ({ status, kgUsed })),
    makerProfiles: db.makerProfiles.map(({ status }) => ({ status })),
    deliveredOrders: db.orders.map(({ id, status, createdAt }) => ({ id, status, createdAt })),
    orderItems: db.orderItems.map(({ orderId, qty }) => ({ orderId, qty })),
    materialLines: db.materialLines.map(({ kg }) => ({ kg })),
    earnings: db.earnings.map(({ amount }) => ({ amount })),
    deliveryAuditLogs: db.auditLogs
      .filter((entry) => entry.objectType === 'order' && entry.action === 'order.deliver')
      .map(({ objectId, createdAt }) => ({ objectId, createdAt })),
  };
}

/**
 * Load the minimal persisted fields needed for the admin dashboard metrics.
 * @returns {Promise<object>} Raw admin KPI inputs.
 */
export async function getAdminDashboardData() {
  const db = getDatabase();
  return {
    settings: {
      gate: { ...db.settings.gate },
      targets: { ...db.settings.targets },
    },
    orders: db.orders.map(({
      id, status, paymentStatus, paymentMethod, total, createdAt,
    }) => ({ id, status, paymentStatus, paymentMethod, total, createdAt })),
    orderItems: db.orderItems.map(({ orderId, productId, qty }) => ({
      orderId,
      productId,
      qty,
    })),
    products: db.products.map(({ id, isPreorder }) => ({ id, isPreorder })),
    pieces: db.pieces.map(({ status, kgUsed, reviewedAt, createdAt }) => ({
      status,
      kgUsed,
      reviewedAt,
      createdAt,
    })),
    makerProfiles: db.makerProfiles.map(({ status, userId }) => ({ status, userId })),
    materialLines: db.materialLines.map(({ kg, createdAt }) => ({ kg, createdAt })),
    deliveryAuditLogs: db.auditLogs
      .filter((entry) => entry.objectType === 'order' && entry.action === 'order.deliver')
      .map(({ objectId, createdAt }) => ({ objectId, createdAt })),
    donations: db.donations.map(({ status }) => ({ status })),
    earnings: db.earnings.map(({ makerId, amount, status }) => ({
      makerId,
      amount,
      status,
    })),
    payouts: db.payouts.map(({ status }) => ({ status })),
  };
}
