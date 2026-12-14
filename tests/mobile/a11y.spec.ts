import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { KNOWN_A11Y, note, openRoute, routes } from './helpers'

for (const route of routes) {
  test(`a11y: ${route.name}`, async ({ page }, info) => {
    await openRoute(page, route)
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    const known = bad.filter((v) => KNOWN_A11Y[v.id])
    const unknown = bad.filter((v) => !KNOWN_A11Y[v.id])
    known.forEach((v) => note(info, 'known a11y', `${v.id} x${v.nodes.length} (${KNOWN_A11Y[v.id]})`))
    expect(unknown.map((v) => `${v.id} x${v.nodes.length}: ${v.nodes[0]?.target}`), 'serious/critical axe violations').toEqual([])
  })
}
