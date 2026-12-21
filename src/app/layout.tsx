import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-ext-500.css'
import '@fontsource/inter/latin-ext-600.css'
import '@fontsource/lora/latin-400.css'
import '@fontsource/lora/latin-ext-400.css'
import '@fontsource/lora/latin-700.css'
import '@fontsource/lora/latin-ext-700.css'
import '@fontsource/playfair-display/latin-700.css'
import '@fontsource/playfair-display/latin-ext-700.css'
import '../design/tokens.css'
import './globals.css'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { TelemetryProvider } from '../features/telemetry/TelemetryProvider.tsx'
import { defaultRobots } from '../features/seo/indexing.ts'
import { siteUrl } from '../features/seo/site-url.ts'
import { themeBootstrapScript } from '../features/theme/theme'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: 'zakrzewski.ai',
    template: '%s · zakrzewski.ai',
  },
  description: 'Zrozumieć AI. Zrozumieć przyszłość.',
  robots: defaultRobots(),
  alternates: {
    types: {
      'application/rss+xml': [{ url: '/rss.xml', title: 'RSS' }],
    },
  },
}
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
        <TelemetryProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </TelemetryProvider>
      </body>
    </html>
  )
}
