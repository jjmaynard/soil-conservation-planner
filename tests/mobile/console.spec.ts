import { expect, test } from '@playwright/test'
import { openRoute, routes } from './helpers'

for (const route of routes) {
  test(`console: ${route.name}`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)))
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url().slice(0, 120)}`))
    await openRoute(page, route)
    expect(errors).toEqual([])
  })
}
