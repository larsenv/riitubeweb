import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');

  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/RiiTube - Watch YouTube on your Wii/);
});

test('has logo and main description', async ({ page }) => {
  await page.goto('/');

  // Check for the logo
  const logo = page.locator('.logo');
  await expect(logo).toBeVisible();

  // Check for the main description text
  await expect(page.locator('body')).toContainText('RiiTube: Watch YouTube on your Wii');
});

test('has discord widget', async ({ page }) => {
  await page.goto('/');

  // Check for the discord iframe
  const discordIframe = page.locator('.discord-container iframe');
  await expect(discordIframe).toBeVisible();
});

test('dev server security checks', async ({ request }) => {
  const traversal = await request.get('/..%2fpackage.json');
  expect(traversal.status()).toBe(403);

  const nullByte = await request.get('/index.html%00.png');
  expect(nullByte.status()).toBe(400);

  const hidden = await request.get('/.git/config');
  expect(hidden.status()).toBe(403);

  const nodeModules = await request.get('/node_modules/@playwright/test/package.json');
  expect(nodeModules.status()).toBe(403);

  const head404 = await request.head('/definitely-does-not-exist');
  expect(head404.status()).toBe(404);
});
