import catalogue from '../../data/demo/catalogue.json';

function indexedFiles(prefix, count, suffix) {
  return Array.from({ length: count }, (_, index) => (
    `${prefix}-${String(index + 1).padStart(2, '0')}${suffix}`
  ));
}

const productSlugs = [
  ...catalogue.samples.map(({ slug }) => slug),
  ...catalogue.additionalProductNames.map((name) => (
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  )),
];

export const demoImageFiles = {
  products: productSlugs.map((slug) => `${slug}-1.jpg`),
  makers: [
    'maker-01.jpg',
    'maker-02.jpg',
    'maker-03.jpg',
    'maker-04.jpg',
    'maker-01.jpg',
    'maker-06.jpg',
    'maker-07.jpg',
    'maker-08.jpg',
    'maker-09.jpg',
    'maker-10.jpg',
    'maker-11.jpg',
    'maker-12.jpg',
  ],
  pieces: indexedFiles('piece', 15, '-1.jpg'),
  donations: indexedFiles('donation', 5, '-pickup.jpg'),
  orders: indexedFiles('order', 5, '-delivery.jpg'),
};

/**
 * Get a deterministic demo image URL, cycling through available files as needed.
 * @param {string} folder Demo image folder name.
 * @param {number} index Zero-based record index.
 * @returns {string} Base-path-aware public image URL.
 */
export function demoImage(folder, index) {
  const files = demoImageFiles[folder];
  if (!files) throw new Error(`Unknown demo image folder "${folder}".`);
  if (!Number.isInteger(index) || index < 0) {
    throw new TypeError('Demo image index must be a non-negative integer.');
  }

  const baseUrl = import.meta.env.BASE_URL;
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${base}demo/${folder}/${files[index % files.length]}`;
}
