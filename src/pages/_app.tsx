import 'leaflet/dist/leaflet.css'

import type { AppProps } from 'next/app'
import { Catamaran } from 'next/font/google'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

import '#components/Map/leaflet-custom.css'
import '#src/styles/color-system.css'
import '#src/globals.css'
import '#src/styles/soil-map.css'

import SidebarLayout from '#components/layout/SidebarLayout'
import Breadcrumbs from '#components/layout/Breadcrumbs'

const catamaran = Catamaran({
  subsets: ['latin'],
  variable: '--font-catamaran',
})

const App = ({ Component, pageProps }: AppProps) => {
  const router = useRouter()
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  }))

  // Routes that don't need sidebar (full-width pages)
  const fullWidthRoutes = ['/', '/login', '/setup']
  const isFullWidth = fullWidthRoutes.includes(router.pathname)
  const isFieldAnalysisDetailRoute =
    router.pathname === '/field-analysis/[fieldId]' ||
    router.pathname === '/field-analysis/hybrid/[fieldId]'

  return (
    <QueryClientProvider client={queryClient}>
      <>
        <Head>
          <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <meta
            name="description"
            content="Soil Interpretation Explorer - Interactive Soil Survey Platform for NRCS soil scientists"
          />
          <title>Soil Interpretation Engine - Soil Survey Interactive Mapping</title>
        </Head>
        <main className={`${catamaran.variable} font-sans text-base ${isFullWidth ? 'min-h-dvh overflow-y-auto' : 'h-screen h-[100dvh] overflow-hidden'}`}>
          {!isFullWidth && (
            <a
              href="#page-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-forest-800 focus:shadow-lg"
            >
              Skip to content
            </a>
          )}
          {isFullWidth ? (
            // Dashboard gets no sidebar
            <Component {...pageProps} />
          ) : (
            // All module pages get sidebar + breadcrumbs
            <SidebarLayout>
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                <Breadcrumbs />
                <div
                  id="page-content"
                  role="region"
                  aria-label="Page content"
                  tabIndex={isFieldAnalysisDetailRoute ? -1 : 0}
                  className={`flex-1 flex flex-col ${isFieldAnalysisDetailRoute ? 'overflow-auto md:overflow-hidden' : 'overflow-auto'} ${(router.pathname === '/soil-map' || router.pathname.startsWith('/soil-health/assessment') || isFieldAnalysisDetailRoute) ? '' : 'p-4 md:p-6 bg-surface'}`}
                >
                  <Component {...pageProps} />
                </div>
              </div>
            </SidebarLayout>
          )}
        </main>
      </>
    </QueryClientProvider>
  )
}

export default App
