import { expect, test } from '@playwright/test'
import { isPhoneWidth, openRoute, routes, runDomAudit } from './helpers'

// Keyboard-open behaviour cannot be emulated in Playwright; it is on the real-device checklist.
for (const route of routes) {
  test(`forms: inputs >=16px on phones: ${route.name}`, async ({ page }) => {
    await openRoute(page, route)
    test.skip(!isPhoneWidth(page), 'iOS auto-zoom only matters at phone widths')
    const dom = await runDomAudit(page)
    expect(dom.smallInputs.map((i) => `${i.fontSizePx}px ${i.selector}`)).toEqual([])
  })
}
