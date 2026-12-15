import { expect, test } from '@playwright/test'
import { openRoute, routes } from './helpers'

// Runs only in the "Dark mode" project (colorScheme: 'dark'). The app is light-only, so a phone
// set to dark mode must still get light backgrounds and readable text. Regression guard for the
// brown-header / black-text bug caused by a half-built prefers-color-scheme block.
test.skip(({ colorScheme }) => colorScheme !== 'dark', 'dark-mode project only')

type Finding = { selector: string; text: string; ratio: number }

const analyze = () => {
  type RGBA = [number, number, number, number]
  const parse = (s: string): RGBA => {
    const m = s.match(/rgba?\(([^)]+)\)/)
    if (!m) throw new Error(`Unparseable color: ${s}`)
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number)
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]
  }
  const lum = ([r, g, b]: RGBA) => {
    const f = (v: number) => {
      const c = v / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const ratio = (a: RGBA, b: RGBA) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  // Effective opaque background, or null when an image/gradient sits behind the element.
  const background = (el: Element): RGBA | null => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (cs.backgroundImage !== 'none') return null
      const c = parse(cs.backgroundColor)
      if (c[3] > 0.5) return c
    }
    return [255, 255, 255, 1]
  }
  const selectorOf = (el: Element) =>
    el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')

  const bodyBg = background(document.body)!
  const findings: Finding[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seen = new Set<Element>()
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const el = t.parentElement
    if (!el || seen.has(el) || !t.textContent?.trim()) continue
    seen.add(el)
    if (el.closest('.leaflet-container, script, style, noscript, [disabled], [aria-disabled="true"]')) continue
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue
    if (r.bottom < 0 || r.top > innerHeight * 2) continue
    const bg = background(el)
    if (!bg) continue
    const fg = parse(cs.color)
    const rt = ratio(fg, bg)
    if (rt < 3) findings.push({ selector: selectorOf(el), text: t.textContent.trim().slice(0, 40), ratio: Math.round(rt * 100) / 100 })
  }
  return {
    prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    bodyLuminance: lum(bodyBg),
    findings,
  }
}

for (const route of routes) {
  test(`dark mode stays light and readable: ${route.name}`, async ({ page }) => {
    await openRoute(page, route)
    const dark = await page.evaluate(analyze)
    expect(dark.prefersDark, 'browser is emulating dark mode').toBe(true)
    expect(dark.bodyLuminance, 'page background must stay light in dark mode').toBeGreaterThan(0.6)

    // Low contrast that also exists in light mode is a separate (pre-existing) issue. Only fail on
    // text that gets worse because the OS is in dark mode.
    await page.emulateMedia({ colorScheme: 'light' })
    const light = await page.evaluate(analyze)
    const lightKeys = new Set(light.findings.map((f) => `${f.selector}|${f.text}`))
    const darkOnly = dark.findings.filter((f) => !lightKeys.has(`${f.selector}|${f.text}`))
    expect(darkOnly, 'text with contrast below 3:1 only in dark mode').toEqual([])
    for (const f of light.findings) {
      test.info().annotations.push({ type: 'low contrast in light mode too', description: `${f.text} (${f.ratio}:1)` })
    }
  })
}
