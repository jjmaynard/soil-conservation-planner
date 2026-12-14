import { expect, test } from '@playwright/test'
import { openRoute, routes, runDomAudit } from './helpers'

for (const route of routes) {
  test(`layout: ${route.name}`, async ({ page }) => {
    await openRoute(page, route)
    const meta = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(meta, 'viewport meta present').toBeTruthy()
    expect(meta).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/)

    const dom = await runDomAudit(page)
    expect(dom.summary.hasHorizontalScroll, `document scrollWidth ${dom.summary.documentScrollWidth} > ${dom.summary.viewportWidth}`).toBe(false)
    expect(dom.overflows.map((o) => o.selector), 'elements overflowing the viewport edge').toEqual([])
  })
}
