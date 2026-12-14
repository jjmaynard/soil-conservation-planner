import { expect, test } from '@playwright/test'
import { note, openRoute, routes, runDomAudit } from './helpers'

for (const route of routes) {
  test(`targets: ${route.name}`, async ({ page }, info) => {
    // Desktop uses compact controls by design; the target-size gate is for touch projects.
    test.skip(info.project.name === 'Desktop Chrome', 'desktop is a regression guard only')
    await openRoute(page, route)
    const dom = await runDomAudit(page)
    const fails = dom.smallTargets.filter((t) => t.tier === 'fail')
    const warns = dom.smallTargets.filter((t) => t.tier === 'warn')
    if (warns.length) note(info, 'warn 24-43px', `${warns.length}: ` + warns.slice(0, 5).map((t) => `${t.width}x${t.height} ${t.selector.slice(-50)}`).join(' | '))
    if (dom.crowdedTargets.length) note(info, 'crowded <8px', `${dom.crowdedTargets.length}`)
    expect(fails.map((t) => `${t.width}x${t.height} ${t.selector}`), 'targets under 24x24').toEqual([])
  })
}
