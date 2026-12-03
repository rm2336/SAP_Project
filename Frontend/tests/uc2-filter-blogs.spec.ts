import { expect, test } from '@playwright/test'
import { blogEditor, createBlog, login, registerAccount, uniqueName } from './support'

// UC2 Filter Blogs. Category text plus Filter Posts is the filter control.

test.describe('UC2 Filter Blogs', () => {
  const username = uniqueName('reader')
  const password = 'correct-horse'
  const travelTitle = uniqueName('Ferry')
  const foodTitle = uniqueName('Stew')

  test.beforeAll(async ({ request }) => {
    await registerAccount(request, {
      username,
      password,
      email: `${username}@example.com`,
      role: 'user',
    })
    await createBlog(request, { title: travelTitle, category: 'Travel', contents: 'The ferry leaves at dawn' })
    await createBlog(request, { title: foodTitle, category: 'Food', contents: 'Stew for dinner' })
  })

  test.beforeEach(async ({ page }) => {
    await login(page, username, password)
    await page.getByRole('link', { name: 'Blog' }).click()
  })

  test('normal flow: posts outside the chosen category are hidden', async ({ page }) => {
    const editor = blogEditor(page)
    await editor.getByPlaceholder('Filter inputs').fill('Travel')
    await editor.getByRole('button', { name: 'Filter Posts' }).click()

    await expect(editor.getByRole('listitem').filter({ hasText: travelTitle })).toBeVisible()
    await expect(editor.getByRole('listitem').filter({ hasText: foodTitle })).toHaveCount(0)
  })

  test('alternate flow: clearing the filter shows every category again', async ({ page }) => {
    const editor = blogEditor(page)
    await editor.getByPlaceholder('Filter inputs').fill('Travel')
    await editor.getByRole('button', { name: 'Filter Posts' }).click()
    await editor.getByPlaceholder('Filter inputs').fill('')
    await editor.getByRole('button', { name: 'Filter Posts' }).click()

    await expect(editor.getByRole('listitem').filter({ hasText: travelTitle })).toBeVisible()
    await expect(editor.getByRole('listitem').filter({ hasText: foodTitle })).toBeVisible()

    await editor.getByPlaceholder('Filter inputs').fill('Food')
    await editor.getByRole('button', { name: 'Filter Posts' }).click()
    await expect(editor.getByRole('listitem').filter({ hasText: foodTitle })).toBeVisible()
    await expect(editor.getByRole('listitem').filter({ hasText: travelTitle })).toHaveCount(0)
  })

  test('exceptional flow: no categories are available when the post list fails to load', async ({ page }) => {
    await page.route('http://127.0.0.1:8000/blogs', (route) => {
      if (route.request().method() === 'GET') {
        route.abort()
        return
      }
      route.continue()
    })
    await page.reload()

    const editor = blogEditor(page)
    await expect(editor.getByRole('listitem')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Blog Editor' })).toBeVisible()
  })
})
