/** Profile sieci N09 — wartości CDP Network.emulateNetworkConditions (bajty/s, ms). */
export type Us25NetworkProfile = {
  id: 'mobile-slow-4g' | 'desktop-broadband'
  label: string
  downloadThroughput: number
  uploadThroughput: number
  latency: number
}

/** ~1,5 Mb/s down, 750 kb/s up, 40 ms RTT (profil mobilny laboratoryjny). */
export const US25_MOBILE_NETWORK: Us25NetworkProfile = {
  id: 'mobile-slow-4g',
  label: 'mobilny · ~1,5 Mb/s down, 40 ms RTT',
  downloadThroughput: Math.floor((1.5 * 1024 * 1024) / 8),
  uploadThroughput: Math.floor((750 * 1024) / 8),
  latency: 40,
}

/** Sztywny szerokopasmowy profil desktop (bez sztucznego spowolnienia). */
export const US25_DESKTOP_NETWORK: Us25NetworkProfile = {
  id: 'desktop-broadband',
  label: 'desktop · 20 Mb/s down, 5 ms RTT',
  downloadThroughput: Math.floor((20 * 1024 * 1024) / 8),
  uploadThroughput: Math.floor((10 * 1024 * 1024) / 8),
  latency: 5,
}

export function networkProfileForDevice(id: 'mobile' | 'desktop'): Us25NetworkProfile {
  return id === 'mobile' ? US25_MOBILE_NETWORK : US25_DESKTOP_NETWORK
}

export type Us25MeasurementProfileLog = {
  device: 'mobile' | 'desktop'
  viewport: { width: number; height: number }
  cpuThrottleRate: number
  network: Us25NetworkProfile
}
