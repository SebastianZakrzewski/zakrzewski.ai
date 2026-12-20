import createMDX from '@next/mdx'
import { buildSecurityHeaders } from './scripts/security-headers.mjs'

const withMDX = createMDX({})

export default withMDX({
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    const securityHeaders = buildSecurityHeaders()
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
})
