import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'
import { isPhoneWidth, note, openRoute } from './helpers'

const route = { path: '/soil-map', name: 'soil-map' }

type Box = { x: number; y: number; width: number; height: number }

const rect = async (loc: Locator): Promise<Box> => {
  const b = await loc.boundingBox()
  if (!b) throw new Error('element not visible')
  return b
}
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

const layersPanel = (page: import('@playwright/test').Page) =>
  page.getByText('Data Layers', { exact: true }).locator('xpath=ancestor::div[contains(@class,"absolute")][1]')

test.describe('soil-map flows', () => {
  test('map canvas fills the viewport below the app header', async ({ page }) => {
    await openRoute(page, route)
    const vp = page.viewportSize()!
    const map = await rect(page.locator('.leaflet-container').first())
    const sidebar = vp.width >= 1024 ? 300 : 0 // desktop sidebar is 288px (lg+)
    expect(map.width).toBeGreaterThanOrEqual(vp.width - sidebar - 1)
    const headerAllowance = vp.width <= 1023 ? 140 : 60 // mobile header + breadcrumbs
    expect(map.height).toBeGreaterThanOrEqual(vp.height - headerAllowance)
  })

  test('default-open layer panel leaves >=60% of the viewport clear', async ({ page }, info) => {
    await openRoute(page, route)
    test.skip(!isPhoneWidth(page), 'phone widths only')
    const vp = page.viewportSize()!
    const panel = await rect(layersPanel(page))
    const areaCovered = (panel.width * panel.height) / (vp.width * vp.height)
    const heightCovered = panel.height / vp.height
    note(info, 'panel coverage', `area ${(areaCovered * 100).toFixed(0)}%, height ${(heightCovered * 100).toFixed(0)}% of viewport`)
    expect(1 - areaCovered, 'unobstructed viewport area').toBeGreaterThanOrEqual(0.6)
  })

  test('search button does not overlap the layers panel and there is only one', async ({ page }) => {
    await openRoute(page, route)
    const button = page.getByRole('button', { name: 'Search location' })
    await expect(button, 'exactly one search button').toHaveCount(1)
    const search = await rect(button)
    const panel = await rect(layersPanel(page))
    expect(overlaps(search, panel), `search ${JSON.stringify(search)} vs panel ${JSON.stringify(panel)}`).toBe(false)
  })

  test('one-finger touch drag pans the map', async ({ page }, info) => {
    test.skip(!info.project.use.hasTouch, 'touch projects only')
    await openRoute(page, route)
    const vp = page.viewportSize()!
    const pane = page.locator('.leaflet-map-pane')
    const before = await pane.evaluate((el) => getComputedStyle(el).transform)
    // find a point on open map (not under a panel or a leaflet control) to start the drag
    const start = await page.evaluate(() => {
      for (let fy = 0.75; fy >= 0.35; fy -= 0.05) {
        for (let fx = 0.9; fx >= 0.1; fx -= 0.05) {
          const px = Math.round(window.innerWidth * fx)
          const py = Math.round(window.innerHeight * fy)
          const el = document.elementFromPoint(px, py)
          if (el && el.closest('.leaflet-container') && !el.closest('.leaflet-control')) return { x: px, y: py }
        }
      }
      return null
    })
    expect(start, 'an uncovered map point exists to start a drag').not.toBeNull()
    const { x, y } = start!
    const cdp = await page.context().newCDPSession(page)
    const pt = (px: number, py: number) => [{ x: px, y: py }]
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x, y) })
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x - i * 15, y - i * 8) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(600)
    const after = await pane.evaluate((el) => getComputedStyle(el).transform)
    expect(after, 'map pane transform changes after a drag').not.toBe(before)
  })
})
