import { defineConfig, devices } from '@playwright/test'

const PORT = 3107

// NOTE: Chromium-only emulation (WebKit not installed). iPhone/iPad entries use Chromium
// with the device viewport/touch/UA, which is NOT real Safari.
const chromiumFrom = (d: (typeof devices)[string]) => {
  const { defaultBrowserType, ...rest } = d
  return { ...rest, browserName: 'chromium' as const }
}

export default defineConfig({
  testDir: 'tests/mobile',
  timeout: 90_000,
  workers: 3,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'tests/mobile/results.json' }]],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  // Requires a production build first: `npx next build --no-lint`
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'Pixel 7', use: chromiumFrom(devices['Pixel 7']) },
    { name: 'iPhone SE (chromium)', use: chromiumFrom(devices['iPhone SE']) },
    { name: 'iPad Mini (chromium)', use: chromiumFrom(devices['iPad Mini']) },
    { name: 'Landscape 844x390', use: { ...chromiumFrom(devices['Pixel 7']), viewport: { width: 844, height: 390 } } },
    // Phone with OS dark mode on: the app is light-only and must not turn dark/low-contrast.
    { name: 'Dark mode (iPhone 13)', use: { ...chromiumFrom(devices['iPhone 13']), colorScheme: 'dark' } },
    { name: 'Desktop Chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
})
