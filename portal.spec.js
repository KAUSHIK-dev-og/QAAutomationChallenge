const { test, expect } = require('@playwright/test');
const path = require('path');

const APP_URL = 'file://' + path.join(__dirname, '..', 'app.html');
const VALID_USER = 'login';
const VALID_PASS = 'Password123';

test.beforeEach(async ({ page }) => {
  await page.goto(APP_URL);
});

// ---------------------------------------------------------------------------
// TEST 1 — Accessibility: the "Products" nav item is marked as a focusable
// control (tabindex=0), so a keyboard-only user should be able to Tab to it
// and open the dropdown with Enter/Space, the same way a mouse user opens it
// by hovering.
// ---------------------------------------------------------------------------
test('Keyboard user can open the Products dropdown via focus + Enter', async ({ page }) => {
  const productsNav = page.locator('#prod');
  const dropdown = page.locator('#menu');

  await productsNav.focus();
  await expect(productsNav).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(dropdown).toBeVisible();
});

// ---------------------------------------------------------------------------
// TEST 2 — Login: a user typing their password character-by-character
// (as any real keyboard user does) should be able to sign in successfully.
// ---------------------------------------------------------------------------
test('User can sign in after typing credentials character-by-character', async ({ page }) => {
  const username = page.locator('#u');
  const password = page.locator('#p');
  const signInBtn = page.locator('#signin');
  const message = page.locator('#msg');

  await username.fill(VALID_USER);
  await password.pressSequentially(VALID_PASS, { delay: 40 });

  await expect(password).toHaveValue(VALID_PASS);

  await signInBtn.click();
  await expect(message).toHaveText('Successful sign in');
});

// ---------------------------------------------------------------------------
// TEST 3 — Stability: once loaded, the Sign In control referenced early in a
// user/test session should remain the same, attached element throughout the
// login flow (a common assumption for anything that caches a locator/handle).
// ---------------------------------------------------------------------------
test('Sign In button element remains stable and attached throughout the flow', async ({ page }) => {
  const signInHandle = await page.locator('#signin').elementHandle();

  await page.locator('#u').fill(VALID_USER);
  await page.locator('#p').pressSequentially(VALID_PASS, { delay: 20 });

  const stillAttached = await signInHandle.evaluate((el) => el.isConnected);
  expect(stillAttached).toBe(true);
});

// ---------------------------------------------------------------------------
// TEST 4 — Accessibility/keyboard flow: a keyboard user who tabs to Sign In,
// pauses briefly to review the form, and then presses Enter should submit it.
// ---------------------------------------------------------------------------
test('Keyboard user can submit by focusing Sign In and pressing Enter', async ({ page }) => {
  const message = page.locator('#msg');

  await page.locator('#u').fill(VALID_USER);
  await page.locator('#p').fill(VALID_PASS);

  await page.locator('#signin').focus();
  await expect(page.locator('#signin')).toBeFocused();

  // A user reviewing the form before submitting — a brief, realistic pause.
  await page.waitForTimeout(1500);

  await page.keyboard.press('Enter');
  await expect(message).toHaveText('Successful sign in');
});
