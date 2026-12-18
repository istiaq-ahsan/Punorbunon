import { expect, test } from '@playwright/test';

const accounts = {
  admin: 'Admin',
  trainer: 'Trainer',
  maker: 'Maker',
  delivery: 'Delivery',
  customer: 'Customer',
};

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=',
  'base64',
);

async function signInAs(page, role) {
  await page.goto('/login');
  await page.getByRole('button', { name: new RegExp(`Use ${accounts[role]}`) }).click();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

async function addFirstAvailableProductToCart(page) {
  await page.goto('/shop');
  const productLink = page.locator('main a[href^="/shop/"]').first();
  await expect(productLink).toBeVisible();
  await productLink.click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('status')).toContainText('Added to your cart.');
}

async function createPaidOrder(page) {
  await signInAs(page, 'customer');
  await addFirstAvailableProductToCart(page);
  await page.goto('/cart');
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await page.getByRole('button', { name: 'Place order' }).click();
  await page.getByRole('button', { name: 'Simulate success' }).click();
  await expect(page).toHaveURL(/\/account\/orders\//);
  const orderId = page.url().split('/').pop();
  return orderId;
}

test('Journey 1: donor request is picked up, sorted, assigned, and tracked', async ({ page }) => {
  const donorName = 'E2E Journey One Donor';
  await page.goto('/donate');
  await page.getByLabel('Donor name').fill(donorName);
  await page.getByLabel('Phone number').fill('01700123456');
  await page.getByLabel('Pickup address').fill('12 Demo Street');
  await page.getByRole('checkbox').first().check();
  await page.getByLabel('Estimated bags').fill('1');
  await page.getByRole('button', { name: 'Submit donation' }).click();
  await expect(page.getByRole('heading', { name: 'Donation request received' })).toBeVisible();

  const trackingHref = await page.getByRole('link', { name: 'Track donation' }).getAttribute('href');
  const donationId = trackingHref.split('/').pop();

  await signInAs(page, 'admin');
  await page.goto(`/admin/donations/${donationId}`);
  await page.getByRole('button', { name: 'Confirm and schedule' }).click();
  await expect(page.getByText('Pickup scheduled', { exact: true })).toBeVisible();

  await signInAs(page, 'delivery');
  await page.goto('/delivery');
  const pickupCard = page.getByRole('listitem').filter({ hasText: donorName });
  await pickupCard.getByRole('link', { name: 'Open pickup task' }).click();
  await page.getByLabel('Weight (kg)').fill('2');
  await page.getByLabel('Pickup photo').setInputFiles({
    name: 'pickup.png',
    mimeType: 'image/png',
    buffer: tinyPng,
  });
  await page.getByRole('button', { name: 'Save and complete pickup' }).click();

  await signInAs(page, 'admin');
  await page.goto('/admin/sorting');
  const donationOption = page.locator('select option').filter({ hasText: donationId });
  await expect(donationOption).toHaveCount(1);
  await page.getByLabel('Donation to sort').selectOption({
    label: await donationOption.innerText(),
  });
  await page.getByRole('button', { name: 'Add material line' }).click();
  await page.getByLabel('Weight (kg)').fill('1');
  await page.getByRole('button', { name: 'Save materials and mark sorted' }).click();
  await page.getByRole('button', { name: 'Generate bundle code' }).click();
  await expect(page.getByRole('heading', { name: /Bundle / })).toBeVisible();
  await page.getByRole('button', { name: 'Assign bundle' }).click();

  await page.goto(trackingHref);
  const timeline = page.getByRole('list', { name: 'Donation status timeline' });
  await expect(timeline.getByText('Assigned to a maker', { exact: true })).toBeVisible();
  await expect(timeline.getByText('Picked up', { exact: true })).toBeVisible();
  await expect(timeline.getByText('Sorted', { exact: true })).toBeVisible();
});

test('Journey 2: maker remakes a piece, trainer approves it, and earnings accrue', async ({ page }) => {
  const title = 'E2E Journey Two Reclaimed Pouch';
  const remakeTitle = `${title} Reinforced`;

  await signInAs(page, 'maker');
  await page.goto('/seller/pieces/new');
  await page.getByRole('button', { name: 'Start making' }).click();
  await page.getByLabel('Piece photos').setInputFiles({
    name: 'piece.png',
    mimeType: 'image/png',
    buffer: tinyPng,
  });
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Piece title').fill(title);
  await page.getByLabel('Piece story').fill('A sturdy pouch made from reclaimed cotton.');
  await page.getByLabel('Material used (kg)').fill('0.1');
  await page.getByLabel('Proposed price (BDT)').fill('900');
  await page.getByRole('button', { name: 'Review submission' }).click();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  const pieceId = page.url().split('/').pop();

  await signInAs(page, 'trainer');
  await page.goto('/trainer/review');
  const reviewCard = page.getByRole('listitem').filter({ hasText: title });
  await reviewCard.getByRole('link', { name: 'Review piece' }).click();
  await page.getByLabel('Note for remake').fill('Please reinforce the pouch seams.');
  await page.getByRole('button', { name: 'Request a remake' }).click();
  await page.getByRole('button', { name: 'Confirm remake request' }).click();

  await signInAs(page, 'maker');
  await page.goto(`/seller/pieces/${pieceId}`);
  await page.getByRole('button', { name: 'Restart this piece' }).click();
  await page.getByLabel('Piece photos').setInputFiles({
    name: 'piece-remake.png',
    mimeType: 'image/png',
    buffer: tinyPng,
  });
  await expect(page.getByText(/1 selected/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Piece title').fill(remakeTitle);
  await page.getByLabel('Piece story').fill('Reinforced pouch seams, made from reclaimed cotton.');
  await page.getByRole('button', { name: 'Review submission' }).click();
  await page.getByRole('button', { name: 'Submit for review' }).click();

  await signInAs(page, 'trainer');
  await page.goto('/trainer/review');
  const resubmittedCard = page.getByRole('listitem').filter({ hasText: remakeTitle });
  await resubmittedCard.getByRole('link', { name: 'Review piece' }).click();
  const checks = page.getByRole('checkbox');
  await expect(checks).toHaveCount(4);
  for (let index = 0; index < await checks.count(); index += 1) {
    await checks.nth(index).check();
  }
  const approveButton = page.getByRole('button', { name: 'Approve piece' });
  await expect(approveButton).toBeEnabled();
  await approveButton.click();

  await signInAs(page, 'maker');
  await page.goto('/seller/earnings');
  const earningRow = page.getByRole('listitem').filter({ hasText: remakeTitle });
  await expect(earningRow).toContainText('Accrued');
});

test('Journey 3: admin publishes an approved piece and customer pays by mock bKash', async ({ page }) => {
  await signInAs(page, 'admin');
  await page.goto('/admin/products');
  await page.getByRole('link', { name: 'Publish product', exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/products\/[^/]+$/);
  const productTitle = await page.locator('main').getByRole('heading', { level: 2 }).first().innerText();
  await page.getByLabel('Retail price (BDT)').fill('150');
  await expect(page.getByRole('status')).toContainText('Contribution is negative');
  await page.getByLabel('Stock quantity').fill('2');
  await page.getByRole('button', { name: 'Publish approved piece' }).click();

  await signInAs(page, 'customer');
  await page.goto('/shop');
  await page.getByRole('link', { name: productTitle, exact: true }).first().click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/cart');
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await page.getByRole('button', { name: 'Place order' }).click();
  await page.getByRole('button', { name: 'Simulate success' }).click();

  await expect(page).toHaveURL(/\/account\/orders\//);
  await expect(page.getByText('Payment status: Paid', { exact: true })).toBeVisible();
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
});

test('Journey 4: delivery agent completes an order and customer sees the updated timeline', async ({ page }) => {
  const orderId = await createPaidOrder(page);
  await signInAs(page, 'admin');
  await page.goto(`/admin/orders/${orderId}`);
  await page.getByRole('button', { name: 'Mark as packed' }).click();

  await signInAs(page, 'delivery');
  await page.goto('/delivery');
  const orderCard = page.getByRole('listitem').filter({ hasText: orderId });
  const deliveryLink = orderCard.getByRole('link', { name: 'Open delivery task' });
  const deliveryTaskHref = await deliveryLink.getAttribute('href');
  await deliveryLink.click();
  await page.getByRole('button', { name: 'Dispatch order' }).click();
  await page.goto(deliveryTaskHref);
  await page.getByRole('button', { name: 'Mark delivered' }).click();

  await signInAs(page, 'customer');
  await page.goto(`/account/orders/${orderId}`);
  await expect(page.getByText('Delivered', { exact: true })).toBeVisible();
  await expect(page.getByText('Out for delivery', { exact: true })).toBeVisible();
});

test('Journey 5: admin pays accrued maker earnings and maker sees the paid status', async ({ page }) => {
  await signInAs(page, 'admin');
  await page.goto('/admin/payouts');
  await page.getByRole('button', { name: 'Build draft batches' }).click();
  const makerDraft = page.getByRole('listitem')
    .filter({ hasText: 'Ayesha Begum' })
    .filter({ hasText: 'Preparing' });
  await expect(makerDraft).toBeVisible();
  await makerDraft.getByRole('button', { name: 'Approve batch' }).click();
  const makerApprovedBatch = page.getByRole('listitem')
    .filter({ hasText: 'Ayesha Begum' })
    .filter({ hasText: 'Approved' });
  await makerApprovedBatch.getByRole('button', { name: 'Mark paid' }).click();
  await page.getByRole('button', { name: 'Confirm payment' }).click();
  await expect(page.getByRole('listitem')
    .filter({ hasText: 'Ayesha Begum' })
    .filter({ hasText: 'Paid' })).toBeVisible();

  await signInAs(page, 'maker');
  await page.goto('/seller/earnings');
  await expect(page.getByRole('listitem').filter({ hasText: 'Paid' }).first()).toBeVisible();

  await signInAs(page, 'admin');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Admin dashboard' })).toBeVisible();
  await expect(page.getByText('Payouts due')).toBeVisible();
});
