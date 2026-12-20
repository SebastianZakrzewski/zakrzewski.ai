import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@fontsource/lora/latin-400.css'
import '@fontsource/lora/latin-ext-400.css'
import '@fontsource/lora/latin-700.css'
import '@fontsource/lora/latin-ext-700.css'
import '@fontsource/playfair-display/latin-700.css'
import '@fontsource/playfair-display/latin-ext-700.css'
import '../design/tokens.css'
import './globals.css'
import { SiteHeader } from '../components/SiteHeader'
import { themeBootstrapScript } from '../features/theme/theme'

export const metadata: Metadata = {
  title: 'zakrzewski.ai · Podgląd techniczny',
  robots: { index: false, follow: false },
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
        <SiteHeader />
        {children}
      </body>
    </html>
  )
}
