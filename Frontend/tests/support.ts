import { expect, type APIRequestContext, type Page } from '@playwright/test'

export const API = 'http://127.0.0.1:8000'

export type AccountInput = {
  username: string
  password: string
  email: string
  role: 'user' | 'admin'
}

export function uniqueName(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`
}

export async function registerAccount(request: APIRequestContext, account: AccountInput) {
  const response = await request.post(`${API}/accounts`, { data: account })
  expect(response.ok()).toBeTruthy()
}

export async function createBlog(request: APIRequestContext, blog: { title: string, category: string, contents: string }) {
  const response = await request.post(`${API}/blogs`, { data: blog })
  expect(response.ok()).toBeTruthy()
  return response.json()
}

export async function login(page: Page, username: string, password: string) {
  await page.goto('/login')
  await page.getByPlaceholder('Username').fill(username)
  await page.getByPlaceholder('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('link', { name: 'Logout' })).toBeVisible()
}

export function blogEditor(page: Page) {
  return page.getByRole('heading', { name: 'Blog Editor' }).locator('xpath=ancestor::div[1]')
}

export function latestEntries(page: Page) {
  return page.getByRole('heading', { name: 'Latest Entries' }).locator('xpath=ancestor::div[1]')
}
