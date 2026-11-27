import { expect, test, type Page } from '@playwright/test';
import { randomInt } from 'node:crypto';

const email = process.env.BRICAURA_TEST_EMAIL;
const password = process.env.BRICAURA_TEST_PASSWORD;

async function signIn(page: Page) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.locator('#signin-email').fill(email!);
  await page.locator('#signin-password').fill(password!);
  await page.locator('form').filter({ has: page.locator('#signin-email') }).locator('button[type=submit]').click();
  await expect(page).toHaveURL('/dashboard');
}

for (const entity of ['Owner', 'Property', 'Tenant'] as const) {
  test(`${entity} can be created, edited and deleted through the CRM`, async ({ page }) => {
    test.skip(!email || !password, 'Requires a dedicated Supabase fixture account');
    const route = '/' + ({ Owner: 'owners', Property: 'properties', Tenant: 'tenants' } as const)[entity];
    const label = `QA ${entity} ${Date.now()}`;
    const phone = '98' + randomInt(10_000_000, 100_000_000);
    const record = page.getByRole('link', { name: label, exact: true }).first();
    await signIn(page);
    const navigation = page.getByRole('navigation', { name: 'Workspace' });
    await navigation.getByRole('link', { name: ({ Owner: 'Owners', Property: 'Properties', Tenant: 'Tenants' })[entity], exact: true }).click();
    await expect(page).toHaveURL(route);
    await page.getByRole('button', { name: `Add ${entity}`, exact: true }).click();
    const dialog = page.getByRole('dialog');

    switch (entity) {
      case 'Owner':
        await dialog.locator('#owner-name').fill(label);
        await dialog.locator('#owner-phone').fill(phone);
        break;
      case 'Property':
        await dialog.locator('#location').fill(label);
        await dialog.locator('#owner_name').fill('QA linked owner');
        await dialog.locator('#owner_contact').fill(phone);
        break;
      case 'Tenant':
        await dialog.locator('#tenant-name').fill(label);
        await dialog.locator('#tenant-contact').fill(phone);
        await dialog.locator('#locations').fill('Gandhinagar');
        break;
    }

    await dialog.locator('button[type=submit]').click();
    await expect(dialog).toBeHidden();
    await record.click();
    await expect(page).toHaveURL(new RegExp(`${route}/[0-9a-f-]+`));
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await dialog.locator({
      Owner: '#edit-owner-name', Property: '#edit-location', Tenant: '#edit-tenant-name',
    }[entity]).fill(label + ' updated');
    await dialog.locator('button[type=submit]').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: new RegExp(label + ' updated') })).toBeVisible();
    page.once('dialog', confirmation => confirmation.accept());
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page).toHaveURL(route);
    await expect(page.getByRole('link', { name: label + ' updated', exact: true })).toHaveCount(0);
  });
}

test('private routes redirect when signed out', async ({ page }) => {
  await page.goto('/owners');
  await expect(page).toHaveURL('/login');
  await page.goto('/reset-password');
  await expect(page).toHaveURL('/forgot-password');
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
});
