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
        await dialog.locator('#rent').fill('24000');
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
    if (entity === 'Owner') {
      await page.getByRole('link', { name: label, exact: true }).first().click();
      await expect(page).toHaveURL(/\/owners\/[0-9a-f-]+/);
      await page.getByRole('button', { name: 'Edit', exact: true }).click();
      await dialog.locator('#edit-owner-name').fill(label + ' updated');
      await dialog.locator('button[type=submit]').click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('heading', { name: label + ' updated' })).toBeVisible();
      page.once('dialog', confirmation => confirmation.accept());
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(page).toHaveURL(route);
      await expect(page.getByRole('link', { name: label + ' updated', exact: true })).toHaveCount(0);
      return;
    }

    const table = page.getByRole('table', { name: entity === 'Property' ? 'Properties' : 'Tenants' });
    const row = table.getByRole('row').filter({ hasText: label });
    await expect(row).toBeVisible();
    expect(await row.evaluate(element => element.getBoundingClientRect().height)).toBe(40);
    expect(await table.evaluate(element => getComputedStyle(element).fontSize)).toBe('13px');
    expect(await table.locator('thead').evaluate(element => getComputedStyle(element).position)).toBe('sticky');

    if (entity === 'Property') {
      await page.getByRole('button', { name: 'Saved views' }).click();
      await page.getByRole('menuitem', { name: 'Available 2BHK under 25k' }).click();
      await expect(row).toBeVisible();
      await page.getByRole('button', { name: 'Clear filters' }).click();
      await page.getByRole('button', { name: 'Location', exact: true }).click();
      await page.getByLabel('Location contains').fill(label);
      await page.getByRole('button', { name: 'Saved views' }).click();
      await page.getByRole('menuitem', { name: 'Save current view' }).click();
      await page.getByLabel('View name').fill('QA filtered properties');
      await page.getByRole('button', { name: 'Save view' }).click();
      await page.reload();
      await page.getByRole('button', { name: 'Saved views' }).click();
      await page.getByRole('menuitem', { name: 'QA filtered properties' }).click();
      await expect(page.getByRole('button', { name: 'Location: ' + label })).toBeVisible();
      await page.getByRole('button', { name: 'QA filtered properties' }).click();
      await page.getByRole('menuitem', { name: 'Remove current saved view' }).click();
      await page.getByRole('button', { name: 'Clear filters' }).click();
      await page.getByRole('button', { name: 'Columns', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Hide Owner' }).click();
      await expect(table.getByRole('columnheader', { name: 'Owner' })).toHaveCount(0);
      await table.getByRole('button', { name: 'Rent' }).click();
      await expect(table.getByRole('columnheader', { name: 'Rent' })).toHaveAttribute('aria-sort', 'descending');
      await row.getByRole('button', { name: label, exact: true }).click();
    } else {
      await page.getByRole('button', { name: 'Kanban', exact: true }).click();
      await page.getByRole('region', { name: 'New', exact: true }).getByRole('button', { name: new RegExp(label) }).click();
    }

    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(route);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(() => dialog.evaluate(element => Math.round(element.getBoundingClientRect().width))).toBe(480);
    expect(await dialog.evaluate(element => Math.round(element.getBoundingClientRect().right))).toBe(1440);
    await dialog.getByRole('tab', { name: 'Owner' }).click();
    await expect(dialog.getByRole('tabpanel')).toContainText(entity === 'Property' ? 'QA linked owner' : 'Owner details');
    await dialog.getByRole('tab', { name: 'Visits' }).click();
    await expect(dialog.getByLabel('Scheduled visit')).toBeVisible();
    await dialog.getByRole('tab', { name: 'Notes' }).click();
    await dialog.getByLabel('Broker notes').fill('QA drawer note');
    await dialog.getByRole('button', { name: 'Save notes' }).click();
    await expect(dialog.getByText('Notes saved.')).toBeVisible();
    await dialog.getByRole('tab', { name: 'Details' }).click();
    await dialog.getByRole('button', { name: 'Edit', exact: true }).click();
    await dialog.locator(entity === 'Property' ? '#edit-location' : '#edit-tenant-name').fill(label + ' updated');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog.getByRole('heading', { name: label + ' updated', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    if (entity === 'Tenant') await page.getByRole('button', { name: 'Table', exact: true }).click();

    const updatedRow = table.getByRole('row').filter({ hasText: label + ' updated' });
    await updatedRow.getByRole('checkbox').check();
    const toolbar = page.getByRole('toolbar', { name: 'Bulk actions' });
    await toolbar.getByRole('button', { name: 'Change status' }).click();
    const next = entity === 'Property' ? 'Under Discussion' : 'Negotiating';
    await page.getByRole('menuitem', { name: next }).click();
    await expect(updatedRow.getByText(next, { exact: true })).toBeVisible();
    await updatedRow.getByRole('checkbox').check();
    page.once('dialog', confirmation => confirmation.accept());
    await toolbar.getByRole('button', { name: 'Delete' }).click();
    await expect(updatedRow).toHaveCount(0);

  });
}

test('private routes redirect when signed out', async ({ page }) => {
  await page.goto('/owners');
  await expect(page).toHaveURL('/login');
  await page.goto('/reset-password');
  await expect(page).toHaveURL('/forgot-password');
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
});
