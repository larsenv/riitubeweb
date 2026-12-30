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

  const normalizedBypass = await request.get('/foo/..%2f.git/config');
  expect(normalizedBypass.status()).toBe(403);

  const upperCaseNodeModules = await request.get('/NODE_MODULES/@playwright/test/package.json');
  expect(upperCaseNodeModules.status()).toBe(403);

  const packageJson = await request.get('/package.json');
  expect(packageJson.status()).toBe(403);

  const jekyllConfig = await request.get('/_config.yml');
  expect(jekyllConfig.status()).toBe(403);

  const nodeModules = await request.get('/node_modules/@playwright/test/package.json');
  expect(nodeModules.status()).toBe(403);

  const head404 = await request.head('/definitely-does-not-exist');
  expect(head404.status()).toBe(404);
});

test('no console or page errors on homepage', async ({ page }) => {
  const pageErrors: string[] = [];
  const local404s: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.url().startsWith('http://127.0.0.1:8080') && res.status() >= 400) {
      local404s.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto('/');
  expect(pageErrors).toEqual([]);
  expect(local404s).toEqual([]);
});
