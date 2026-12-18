import { MIN_PIECE_PRICE_BDT, PIECE_STATUS, ROLES } from '../lib/constants.js';
import { priceSplit } from '../lib/priceSplit.js';
import { appendAudit } from '../state/audit.js';
import { assertTransition } from '../state/stateMachine.js';
import { appendWorkflowNotification, createWorkflowId } from '../lib/workflowRecords.js';
import { getStorefrontProvider, getWorkflowProvider } from '../providers/storefrontProvider.js';
import * as authService from './authService.js';

const featuredProductLimit = 4;
const sortOptions = [
  { value: 'newest', labelKey: 'shop.sortNewest' },
  { value: 'name', labelKey: 'shop.sortName' },
  { value: 'price-asc', labelKey: 'shop.sortPriceAsc' },
  { value: 'price-desc', labelKey: 'shop.sortPriceDesc' },
];

function compareProducts(first, second, sort) {
  if (sort === 'price-asc') return first.price - second.price;
  if (sort === 'price-desc') return second.price - first.price;
  if (sort === 'name') return first.name.localeCompare(second.name);
  return new Date(second.publishedAt) - new Date(first.publishedAt);
}

function parsePriceFilter(value, label) {
  if (value === '' || value === null || value === undefined) return null;
  const price = Number(value);
  if (!Number.isInteger(price) || price < 0) {
    throw new RangeError(`${label} must be a non-negative whole BDT amount.`);
  }
  return price;
}

async function requireAdmin(action) {
  const user = await authService.getSession();
  if (!user || user.role !== ROLES.ADMIN) {
    throw new Error(`An admin account is required to ${action}.`);
  }
  return user;
}

function getMakerName(db, makerId) {
  const profile = db.makerProfiles.find((entry) => entry.userId === makerId);
  return profile?.displayName
    ?? db.users.find((entry) => entry.id === makerId)?.name
    ?? null;
}

function makeProductSlug(name, pieceId, products) {
  const base = name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    || `piece-${pieceId.slice(-8)}`;
  let slug = base;
  let suffix = 2;
  while (products.some((product) => product.slug === slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

function validateExpectedDate(value, isPreorder) {
  if (!isPreorder) return null;
  if (
    typeof value !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw new TypeError('A valid expected date is required for a preorder.');
  }
  const expectedDate = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(expectedDate.getTime())
    || expectedDate.toISOString().slice(0, 10) !== value
    || value <= new Date().toISOString().slice(0, 10)
  ) {
    throw new TypeError('A future expected date is required for a preorder.');
  }
  return value;
}

/**
 * Load published products matching the combined catalogue filters.
 * @param {object} [filters] Search, category, maker, price range, and sort filters.
 * @returns {Promise<object[]>} Matching public products.
 */
export async function getProducts(filters = {}) {
  const provider = getStorefrontProvider();
  const products = await provider.getProducts();
  const minimum = parsePriceFilter(filters.minPrice, 'Minimum price');
  const maximum = parsePriceFilter(filters.maxPrice, 'Maximum price');
  const query = String(filters.query ?? '').trim().toLocaleLowerCase();

  return products
    .filter((product) => (
      (!filters.category || product.category.slug === filters.category)
      && (!filters.maker || product.maker.id === filters.maker)
      && (minimum === null || product.price >= minimum)
      && (maximum === null || product.price <= maximum)
      && (
        !query
        || `${product.name} ${product.description} ${product.maker.name} ${product.category.name}`
          .toLocaleLowerCase()
          .includes(query)
      )
    ))
    .sort((first, second) => compareProducts(first, second, filters.sort));
}

/**
 * Load one published product by its URL slug.
 * @param {string} slug Product URL slug.
 * @returns {Promise<object|null>} Public product details or null when not found.
 */
export async function getProduct(slug) {
  const provider = getStorefrontProvider();
  const products = await provider.getProducts();
  return products.find((product) => product.slug === slug) ?? null;
}

/**
 * Load categories and maker choices derived from the published catalogue.
 * @returns {Promise<{categories: object[], makers: object[]}>} Product filter options.
 */
export async function getProductFilterOptions() {
  const provider = getStorefrontProvider();
  const [categories, products] = await Promise.all([
    provider.getCategories(),
    provider.getProducts(),
  ]);
  const makers = [...new Map(
    products.map((product) => [product.maker.id, product.maker]),
  ).values()].sort((first, second) => first.name.localeCompare(second.name));

  return { categories, makers, sortOptions };
}

/**
 * Load homepage categories, featured products, and the eight process steps.
 * @returns {Promise<object>} Homepage catalogue content.
 */
export async function getHomeContent() {
  const provider = getStorefrontProvider();
  const [categories, products, steps] = await Promise.all([
    provider.getCategories(),
    provider.getProducts(),
    provider.getHomeSteps(),
  ]);

  return {
    categories,
    featuredProducts: products
      .sort((first, second) => compareProducts(first, second))
      .slice(0, featuredProductLimit),
    steps,
  };
}

/**
 * Load published products and approved pieces that are ready for publication.
 * @returns {Promise<object>} Admin catalogue and publication queue.
 */
export async function getAdminProducts() {
  await requireAdmin('view products');
  const db = await getWorkflowProvider().getDatabase();
  const publishedPieceIds = new Set(db.products.map((product) => product.pieceId));
  const approvedPieces = db.pieces
    .filter((piece) => (
      piece.status === PIECE_STATUS.APPROVED && !publishedPieceIds.has(piece.id)
    ))
    .map((piece) => ({
      id: piece.id,
      title: piece.title,
      proposedPrice: piece.proposedPrice,
      makerName: getMakerName(db, piece.makerId),
      photoUrl: piece.photos[0] ?? null,
    }))
    .sort((first, second) => first.title.localeCompare(second.title));
  const products = db.products
    .map((product) => {
      const piece = db.pieces.find((entry) => entry.id === product.pieceId);
      const category = db.categories.find((entry) => entry.id === product.categoryId);
      return {
        ...product,
        makerName: piece ? getMakerName(db, piece.makerId) : null,
        categoryName: category?.name ?? null,
      };
    })
    .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt));

  return { approvedPieces, products };
}

/**
 * Load an approved piece and publishing options for an admin.
 * @param {string} pieceId Approved piece identifier.
 * @returns {Promise<object|null>} Piece, categories, and settings or null.
 */
export async function getPieceForPublishing(pieceId) {
  await requireAdmin('publish a product');
  const db = await getWorkflowProvider().getDatabase();
  const piece = db.pieces.find((entry) => entry.id === pieceId);
  if (
    !piece
    || piece.status !== PIECE_STATUS.APPROVED
    || db.products.some((product) => product.pieceId === piece.id)
  ) {
    return null;
  }

  return {
    piece: {
      id: piece.id,
      title: piece.title,
      story: piece.story,
      photos: [...piece.photos],
      proposedPrice: piece.proposedPrice,
      makerName: getMakerName(db, piece.makerId),
    },
    categories: db.categories.map(({ id, name, slug }) => ({ id, name, slug })),
    settings: { ...db.settings, split: { ...db.settings.split } },
  };
}

/**
 * Publish an approved piece with a price, category, stock, and preorder settings.
 * @param {string} pieceId Approved piece identifier.
 * @param {{price: number|string, stock: number|string, categoryId: string, isPreorder: boolean, expectedDate?: string}} details Product settings.
 * @returns {Promise<object>} Published product and its price split.
 */
export async function publish(pieceId, details) {
  const admin = await requireAdmin('publish a product');
  if (typeof pieceId !== 'string' || !pieceId.trim()) {
    throw new TypeError('An approved piece identifier is required.');
  }
  if (!details || typeof details !== 'object') {
    throw new TypeError('Product publication settings are required.');
  }
  const priceValue = details.price;
  const stockValue = details.stock;
  const price = typeof priceValue === 'string' && priceValue.trim()
    ? Number(priceValue)
    : priceValue;
  const stock = typeof stockValue === 'string' && stockValue.trim()
    ? Number(stockValue)
    : stockValue;
  const isPreorder = details?.isPreorder;
  if (!Number.isInteger(price) || price < MIN_PIECE_PRICE_BDT) {
    throw new RangeError('Product price must be a positive whole-BDT amount.');
  }
  if (!Number.isInteger(stock) || stock < 0) {
    throw new RangeError('Product stock must be a non-negative whole number.');
  }
  if (typeof isPreorder !== 'boolean') {
    throw new TypeError('A preorder selection is required.');
  }
  const expectedDate = validateExpectedDate(details.expectedDate, isPreorder);

  const provider = getWorkflowProvider();
  const db = await provider.getDatabase();
  const piece = db.pieces.find((entry) => entry.id === pieceId);
  if (!piece) throw new Error('The approved piece could not be found.');
  if (piece.status !== PIECE_STATUS.APPROVED) {
    throw new Error('Only an approved piece can be published.');
  }
  if (db.products.some((product) => product.pieceId === piece.id)) {
    throw new Error('This piece already has a published product.');
  }
  const category = db.categories.find((entry) => entry.id === details.categoryId);
  if (!category) throw new Error('A valid product category is required.');
  if (!Array.isArray(piece.photos) || piece.photos.length === 0) {
    throw new Error('A published product must have at least one piece photo.');
  }

  const now = new Date();
  const product = {
    id: createWorkflowId(),
    pieceId: piece.id,
    slug: makeProductSlug(piece.title, piece.id, db.products),
    categoryId: category.id,
    name: piece.title,
    description: piece.story,
    price,
    stock,
    isPreorder,
    expectedDate,
    publishedAt: now.toISOString(),
  };
  const previousStatus = piece.status;
  piece.status = assertTransition('piece', piece.status, PIECE_STATUS.LISTED);
  db.products.push(product);
  piece.photos.forEach((url, sort) => {
    db.productImages.push({
      id: createWorkflowId(),
      productId: product.id,
      url,
      sort,
    });
  });

  appendAudit(db, {
    userId: admin.id,
    objectType: 'piece',
    objectId: piece.id,
    action: 'piece.publish',
    oldValue: { status: previousStatus },
    newValue: { status: piece.status, productId: product.id },
  }, now);
  appendAudit(db, {
    userId: admin.id,
    objectType: 'product',
    objectId: product.id,
    action: 'product.publish',
    oldValue: null,
    newValue: {
      pieceId: piece.id,
      price: product.price,
      stock: product.stock,
      categoryId: product.categoryId,
      isPreorder: product.isPreorder,
    },
  }, now);
  appendWorkflowNotification(db, piece.makerId, 'piece_published', {
    pieceId: piece.id,
    productId: product.id,
    price: product.price,
  }, now);

  await provider.saveDatabase(db);
  return { product, split: priceSplit(product.price, db.settings) };
}
