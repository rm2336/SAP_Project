import { expect, test } from '@playwright/test'
import { blogEditor, login, registerAccount, uniqueName } from './support'

// This test case attempts to perform stored cross-site scripting.

test.describe('Stored XSS', () => {
    const payload = '<script>alert("xss")</script>'
  const username = uniqueName('author')
  const title = uniqueName('Note')
  const dialogs: string[] = []

  test('normal flow: a stored script that does not execute after refresh', async ( { request, page }) => {
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message())
    dialog.dismiss()
  })

  await registerAccount(request, {
    username,
    password: 'correct-horse',
    email: `${username}@example.com`,
    role: 'user',
  })
  await login(page, username, 'correct-horse')
  await page.getByRole('link', { name: 'Blog' }).click()

  const editor = blogEditor(page)
  await editor.getByPlaceholder('Title').fill(title)
  await editor.getByPlaceholder('Category').fill('Notes')
  await editor.getByPlaceholder('Contents').fill('Example')
  await editor.getByRole('button', { name: 'Create Post' }).click()

  const row = editor.getByRole('listitem').filter({ hasText: title })
  await editor.getByPlaceholder('Title').fill(title)
  await editor.getByPlaceholder('Category').fill('Notes')
  await editor.getByPlaceholder('Contents').fill(payload)
  await row.getByRole('button', { name: 'Edit' }).click()
  await expect(row).toContainText(payload)

  await page.reload()

  await expect(blogEditor(page).getByRole('listitem').filter({ hasText: title })).toContainText(payload)
  expect(dialogs).toEqual([])
  })
})