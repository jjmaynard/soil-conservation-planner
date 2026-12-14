import fs from 'fs'
import path from 'path'
import type { Page, TestInfo } from '@playwright/test'

export type Route = { path: string; name: string; auth?: boolean; note?: string }

export const routes: Route[] = (JSON.parse(fs.readFileSync(path.join(__dirname, 'routes.json'), 'utf8')) as Route[]).filter(
  (r) => !r.path.includes('[') && r.name !== 'rusle2-redirect'
)

const domSrc = fs.readFileSync(path.join(__dirname, 'audit-dom.js'), 'utf8')

export type DomAudit = {
  summary: Record<string, number | boolean>
  overflows: { selector: string; html: string }[]
  smallTargets: { selector: string; width: number; height: number; tier: string; html: string }[]
  crowdedTargets: { elementA: string; elementB: string; gapPx: number }[]
  smallInputs: { selector: string; fontSizePx: number }[]
}

export async function openRoute(page: Page, route: { path: string }) {
  await page.goto(route.path, { waitUntil: 'load' })
  await page.waitForTimeout(2500) // let maps/hydration settle
}

export const runDomAudit = (page: Page) => page.evaluate(domSrc) as Promise<DomAudit>

export const isPhoneWidth = (page: Page) => (page.viewportSize()?.width ?? 0) <= 767

// Findings that exist in MOBILE_AUDIT.md but are not yet remediated. They are recorded as
// annotations (visible in the report) instead of failing the gate.
export const KNOWN_A11Y: Record<string, string> = {
  'color-contrast': 'MOBILE_AUDIT P1 #8 (not yet fixed)',
  'scrollable-region-focusable': 'MOBILE_AUDIT P2 #15',
}

export function note(info: TestInfo, type: string, description: string) {
  info.annotations.push({ type, description })
}
