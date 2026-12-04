import { expect, test } from '@playwright/test'
import { login, registerAccount, uniqueName } from './support'

// UC4 Lock Account. Suspend locks the account. Activate is the unsuspend control.
// The suspension page has no extra confirmation dialog, so the button click is the decision.

test.describe('UC4 Lock Account', () => {
  const admin = uniqueName('admin')
  const offender = uniqueName('member')
  const password = 'correct-horse'

  test.beforeAll(async ({ request }) => {
    await registerAccount(request, {
      username: admin,
      password,
      email: `${admin}@example.com`,
      role: 'admin',
    })
    await registerAccount(request, {
      username: offender,
      password,
      email: `${offender}@example.com`,
      role: 'user',
    })
  })

  test('normal flow: suspending an account locks it', async ({ page }) => {
    await login(page, admin, password)
    await page.getByRole('link', { name: 'Admin Settings' }).click()
    const row = page.getByRole('row', { name: offender })
    await row.getByRole('button', { name: 'Suspend' }).click()

    await expect(row).toContainText('Suspended')
    await page.getByRole('link', { name: 'Logout' }).click()
    await expect(page.getByRole('link', { name: 'Login' })).toBeVisible()
    await page.goto('/login')
    await page.getByPlaceholder('Username').fill(offender)
    await page.getByPlaceholder('Password').fill(password)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page.getByRole('heading', { name: 'Account is suspended.' })).toBeVisible()
  })

  test('alternate flow: activating an account unlocks it', async ({ page }) => {
    await login(page, admin, password)
    await page.getByRole('link', { name: 'Admin Settings' }).click()
    const row = page.getByRole('row', { name: offender })
    await expect(row).toBeVisible()
    const suspend = row.getByRole('button', { name: 'Suspend' })
    if (await suspend.isVisible()) {
      await suspend.click()
      await expect(row).toContainText('Suspended')
    }
    await row.getByRole('button', { name: 'Activate' }).click()
    await expect(row).toContainText('Active')

    await page.getByRole('link', { name: 'Logout' }).click()
    await expect(page.getByRole('link', { name: 'Login' })).toBeVisible()
    await login(page, offender, password)
    await expect(page.getByRole('link', { name: 'Blog' })).toBeVisible()
  })

  test('exceptional flow: a failed account list ends the use case', async ({ page }) => {
    await login(page, admin, password)
    await page.route('http://127.0.0.1:8000/accounts', (route) => {
      if (route.request().method() === 'GET') {
        route.abort()
        return
      }
      route.continue()
    })
    await page.getByRole('link', { name: 'Admin Settings' }).click()

    await expect(page.getByRole('heading', { name: 'Registered Accounts' })).toBeVisible()
    await expect(page.getByRole('row', { name: offender })).toHaveCount(0)
  })

  test('exceptional flow: a user without admin rights cannot lock accounts', async ({ page, request }) => {
    const member = uniqueName('plain')
    await registerAccount(request, {
      username: member,
      password,
      email: `${member}@example.com`,
      role: 'user',
    })
    await login(page, member, password)
    await expect(page.getByRole('link', { name: 'Admin Settings' })).toHaveCount(0)
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'Registered Accounts' })).toHaveCount(0)
  })
})
