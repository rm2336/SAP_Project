import { expect, test } from '@playwright/test'
import { createBlog, latestEntries, login, registerAccount, uniqueName } from './support'

// UC3 Search Blogs. Search matches the post contents, ignoring letter case.

test.describe('UC3 Search Blogs', () => {
  const username = uniqueName('searcher')
  const password = 'correct-horse'
  const ferryTitle = uniqueName('Harbour')
  const marketTitle = uniqueName('Square')

  test.beforeAll(async ({ request }) => {
    await registerAccount(request, {
      username,
      password,
      email: `${username}@example.com`,
      role: 'user',
    })
    await createBlog(request, { title: ferryTitle, category: 'Travel', contents: 'The ferry leaves at dawn' })
    await createBlog(request, { title: marketTitle, category: 'Food', contents: 'Market day in town' })
  })

  test.beforeEach(async ({ page }) => {
    await login(page, username, password)
    await page.goto('/')
  })

  test('normal flow: a search phrase shows the matching posts', async ({ page }) => {
    await page.getByPlaceholder('Search blogs').fill('FERRY')
    await page.getByRole('button', { name: 'Search' }).click()

    await expect(page).toHaveURL(/search=FERRY/)
    await expect(page.getByText('Search results for:')).toBeVisible()
    const entries = latestEntries(page)
    await expect(entries.getByRole('listitem').filter({ hasText: ferryTitle })).toBeVisible()
    await expect(entries.getByRole('listitem').filter({ hasText: marketTitle })).toHaveCount(0)
  })

  test('exceptional flow: a dropped connection ends the search', async ({ page }) => {
    await page.getByPlaceholder('Search blogs').fill('ferry')
    await page.context().setOffline(true)
    const failedNavigation = page.waitForEvent('requestfailed')
    await page.getByRole('button', { name: 'Search' }).click()
    await failedNavigation
    await expect(page.getByText('Search results for:')).toHaveCount(0)
  })
})
