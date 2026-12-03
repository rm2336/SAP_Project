import { expect, test } from '@playwright/test'
import { blogEditor, login, registerAccount, uniqueName } from './support'

// UC1 Manage Blog. The editor form is the new-entry form.
// Create Post is the confirm button. Edit and Delete are the alternate flows.

test.describe('UC1 Manage Blog', () => {
  const username = uniqueName('author')
  const password = 'correct-horse'

  test.beforeAll(async ({ request }) => {
    await registerAccount(request, {
      username,
      password,
      email: `${username}@example.com`,
      role: 'user',
    })
  })

  test.beforeEach(async ({ page }) => {
    await login(page, username, password)
    await page.getByRole('link', { name: 'Blog' }).click()
    await expect(page.getByRole('heading', { name: 'Blog Editor' })).toBeVisible()
  })

  test('normal flow: creating a post succeeds and the post can be read', async ({ page }) => {
    const title = uniqueName('Harbour')
    const editor = blogEditor(page)

    await editor.getByPlaceholder('Title').fill(title)
    await editor.getByPlaceholder('Category').fill('Travel')
    await editor.getByPlaceholder('Contents').fill('The ferry leaves at dawn')
    await editor.getByRole('button', { name: 'Create Post' }).click()

    await expect(editor.getByRole('listitem').filter({ hasText: title })).toContainText('Travel')
    await expect(editor.getByRole('listitem').filter({ hasText: title })).toContainText('The ferry leaves at dawn')
  })

  test('alternate flow: editing an existing post updates it', async ({ page }) => {
    const title = uniqueName('Market')
    const editor = blogEditor(page)

    await editor.getByPlaceholder('Title').fill(title)
    await editor.getByPlaceholder('Category').fill('Food')
    await editor.getByPlaceholder('Contents').fill('Market day in town')
    await editor.getByRole('button', { name: 'Create Post' }).click()

    const row = editor.getByRole('listitem').filter({ hasText: title })
    await expect(row).toBeVisible()
    await editor.getByPlaceholder('Title').fill(title)
    await editor.getByPlaceholder('Category').fill('Food')
    await editor.getByPlaceholder('Contents').fill('Market day was cancelled')
    await row.getByRole('button', { name: 'Edit' }).click()

    await expect(row).toContainText('Market day was cancelled')
  })

  test('alternate flow: deleting an existing post removes it', async ({ page }) => {
    const title = uniqueName('Notebook')
    const editor = blogEditor(page)

    await editor.getByPlaceholder('Title').fill(title)
    await editor.getByPlaceholder('Category').fill('Notes')
    await editor.getByPlaceholder('Contents').fill('A short note')
    await editor.getByRole('button', { name: 'Create Post' }).click()

    const row = editor.getByRole('listitem').filter({ hasText: title })
    await row.getByRole('button', { name: 'Delete' }).click()
    await expect(row).toHaveCount(0)
  })

  test('exceptional flow: a failed create request ends the use case', async ({ page }) => {
    const title = uniqueName('Offline')
    const editor = blogEditor(page)
    await page.route('http://127.0.0.1:8000/blogs', (route) => {
      if (route.request().method() === 'POST') {
        route.abort()
        return
      }
      route.continue()
    })

    await editor.getByPlaceholder('Title').fill(title)
    await editor.getByPlaceholder('Category').fill('Travel')
    await editor.getByPlaceholder('Contents').fill('This post must not be saved')
    await editor.getByRole('button', { name: 'Create Post' }).click()

    await expect(editor.getByRole('listitem').filter({ hasText: title })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Blog Editor' })).toBeVisible()
  })
})
