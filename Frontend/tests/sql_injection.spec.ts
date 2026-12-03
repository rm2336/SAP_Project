import { expect, test } from '@playwright/test'

// This test case attempts to inject SQL into the backend to obtain unauthorised access to another account.

test.describe('SQL Injection', () => {
    const username = '" OR 1=1 --'
    const password = 'anything'

    test('normal flow: attempt to inject SQL and fail', async ( { page }) => {
        await page.goto('/login')
        await page.getByPlaceholder('Username').fill(username)
        await page.getByPlaceholder('Password').fill(password)
        await page.getByRole('button', { name: 'Log in' }).click()
        await expect(page.getByRole('link', { name: 'Logout' })).not.toBeVisible()
    })
})