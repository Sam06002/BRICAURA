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

    const first = dialog.locator({ Owner: '#owner-name', Property: '#location', Tenant: '#tenant-name' }[entity]);
    await expect(first).toBeFocused();
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.locator(':invalid').first()).toBeVisible();

    switch (entity) {
      case 'Owner':
        await dialog.locator('#owner-name').fill(label);
        await dialog.locator('#owner-phone').fill(phone);
        break;
      case 'Property':
        await dialog.locator('#location').fill(label);
        await dialog.locator('#rent').fill('24000');
        await dialog.getByLabel('Type', { exact: true }).selectOption('2BHK');
        await dialog.getByRole('combobox', { name: 'Owner' }).click();
        await page.getByRole('option', { name: '+ Create new owner' }).click();
        await dialog.locator('#owner_name').fill('QA linked owner');
        await dialog.locator('#owner_contact').fill(phone);
        await dialog.getByRole('button', { name: 'Use new owner' }).click();
        await dialog.getByRole('button', { name: /Pricing & availability/ }).click();
        await expect(dialog.locator('#deposit')).toHaveValue('');
        await dialog.locator('#deposit').fill('48000');
        await dialog.locator('#available_from').fill('2026-01-01');
        await dialog.getByRole('button', { name: /Furnishing & amenities/ }).click();
        await dialog.getByLabel('Furnishing', { exact: true }).selectOption('Semi-furnished');
        break;
      case 'Tenant':
        await dialog.locator('#tenant-name').fill(label);
        await dialog.locator('#tenant-contact').fill(phone);
        await dialog.locator('#locations').fill('Gandhinagar');
        break;
    }

    const discard = page.waitForEvent('dialog').then(prompt => prompt.dismiss());
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await discard;
    await dialog.getByRole('button', { name: 'Save & add another' }).click();
    await expect(first).toBeFocused();
    await expect(dialog.locator({ Owner: '#owner-name', Property: '#location', Tenant: '#tenant-name' }[entity])).toHaveValue('');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: `Add ${entity}`, exact: true })).toBeFocused();
    if (entity === 'Owner') {
      const ownerLink = page.getByRole('link', { name: label, exact: true });
      const edit = page.locator('[data-slot=card]').filter({ has: ownerLink }).getByRole('button', { name: 'Edit owner' });
      await edit.click();
      await expect(dialog.locator('#edit-owner-name')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(edit).toBeFocused();
      await ownerLink.click();
      await expect(page).toHaveURL(/\/owners\/[0-9a-f-]+/);
      await page.getByRole('button', { name: 'Edit', exact: true }).click();
      await dialog.locator('#edit-owner-name').fill(label + ' updated');
      await page.keyboard.press('Control+Enter');
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('heading', { name: label + ' updated' })).toBeVisible();
      page.once('dialog', confirmation => confirmation.accept());
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(page).toHaveURL(route);
      await expect(page.getByRole('link', { name: label + ' updated', exact: true })).toHaveCount(0);
      return;
    }

    if (entity === 'Property') {
      // Use this test's property and a dedicated tenant for the visit workflow.
      const tenantName = label + ' visit tenant';
      await page.getByRole('button', { name: 'New', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Tenant', exact: true }).click();
      await dialog.locator('#tenant-name').fill(tenantName);
      await dialog.locator('#tenant-contact').fill(phone);
      await dialog.locator('#locations').fill(label);
      await dialog.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(dialog).toBeHidden();
      await page.goto('/matching');
      const search = page.getByRole('textbox', { name: 'Find tenants' });
      await search.fill(tenantName);
      const visit = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: '2BHK in ' + label, exact: true }) }).getByRole('button', { name: 'Create visit' });
      await visit.click();
      const date = dialog.getByLabel('Visit date');
      await expect(date).toBeFocused();
      await date.fill('2027-01-15');
      await dialog.getByRole('button', { name: 'Save & add another' }).click();
      await expect(search).toBeFocused();
      await expect(page.getByRole('status').filter({ hasText: tenantName })).toBeVisible();
      await visit.click();
      await expect(date).toHaveValue('2027-01-15');
      await page.keyboard.press('Escape');
      await expect(visit).toBeFocused();
      await page.goto('/tenants');
      await page.getByRole('button', { name: tenantName, exact: true }).click();
      await dialog.getByRole('link', { name: 'Open full record' }).click();
      page.once('dialog', confirmation => confirmation.accept());
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(page).toHaveURL('/tenants');
      await page.goto(route);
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
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: label + ' updated', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Edit', exact: true })).toBeFocused();
    const fullRecord = dialog.getByRole('link', { name: 'Open full record' });
    const recordPath = await fullRecord.getAttribute('href');
    await fullRecord.click();
    await expect(page).toHaveURL(recordPath!);
    const edit = page.getByRole('button', { name: 'Edit', exact: true });
    await edit.click();
    const editedField = dialog.locator(entity === 'Property' ? '#edit-location' : '#edit-tenant-name');
    await editedField.fill('Unsaved draft');
    page.once('dialog', prompt => prompt.accept());
    await page.mouse.click(20, 200);
    await expect(dialog).toBeHidden();
    await expect(edit).toBeFocused();
    await edit.click();
    await expect(editedField).toHaveValue(label + ' updated');
    await page.keyboard.press('Escape');
    await page.goto(route);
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

test('dashboard property sheet adapts at 768px and guards custom fields', async ({ page }) => {
  test.skip(!email || !password, 'Requires a dedicated Supabase fixture account');
  await signIn(page);
  const opener = page.getByRole('button', { name: 'New', exact: true });
  await opener.click();
  await page.getByRole('menuitem', { name: 'Property', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Add Property Listing' });
  await expect(sheet.locator('#location')).toBeFocused();
  for (const width of [320, 767, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => sheet.evaluate(element => element.getBoundingClientRect().width)).toBe(width < 768 ? width : 560);
    await expect.poll(() => sheet.evaluate(element => element.getBoundingClientRect().right)).toBe(width);
    expect(await sheet.evaluate(element => element.getBoundingClientRect().height)).toBe(800);
    await expect(sheet.locator('#deposit')).toBeHidden();
    await sheet.getByRole('button', { name: /Notes No notes/ }).scrollIntoViewIfNeeded();
    await expect(sheet.getByRole('heading', { name: 'Add Property Listing' })).toBeInViewport();
    await expect(sheet.getByRole('button', { name: 'Save & add another' })).toBeInViewport();
    expect(await sheet.locator('fieldset').first().evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  await expect(sheet.locator('form > div').first()).toHaveCSS('padding', '24px');
  await sheet.getByRole('button', { name: /Furnishing & amenities/ }).click();
  const lift = sheet.getByRole('button', { name: 'Lift', exact: true });
  await lift.click();
  const dismiss = page.waitForEvent('dialog').then(prompt => prompt.dismiss());
  await page.keyboard.press('Escape');
  await dismiss;
  await expect(lift).toHaveAttribute('aria-pressed', 'true');
  await lift.click();
  await sheet.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(opener).toBeFocused();
});

test('dashboard property owner search reuses a duplicate phone', async ({ page }) => {
  test.skip(!email || !password, 'Requires a dedicated Supabase fixture account');
  const name = 'QA owner ' + Date.now();
  const phone = '98' + randomInt(10_000_000, 100_000_000);
  await signIn(page);
  await page.goto('/owners');
  await page.getByRole('button', { name: 'Add Owner', exact: true }).click();
  const sheet = page.getByRole('dialog');
  await sheet.locator('#owner-name').fill(name);
  await sheet.locator('#owner-phone').fill(phone);
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toBeHidden();

  await page.goto('/properties');
  await page.getByRole('button', { name: 'Add Property', exact: true }).click();
  const picker = sheet.getByRole('combobox', { name: 'Owner' });
  await picker.fill(name);
  await expect(page.getByRole('option', { name: new RegExp(name) })).toBeVisible();
  await page.getByRole('option', { name: '+ Create new owner' }).click();
  await sheet.getByLabel('Phone', { exact: true }).fill('+91 ' + phone);
  await expect(sheet.getByRole('status')).toContainText(name);
  await sheet.getByRole('button', { name: 'Use existing owner' }).click();
  await expect(picker).toHaveValue(new RegExp(name));
  page.once('dialog', prompt => prompt.accept());
  await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.goto('/owners');
  await page.getByRole('link', { name, exact: true }).click();
  page.once('dialog', prompt => prompt.accept());
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL('/owners');
});
