export type DeviceClass = 'mobile' | 'desktop'

const MOBILE_MEDIA = '(max-width: 760px)'

export function deviceClassFromWindow(): DeviceClass {
  if (typeof window === 'undefined') return 'desktop'
  return window.matchMedia(MOBILE_MEDIA).matches ? 'mobile' : 'desktop'
}
