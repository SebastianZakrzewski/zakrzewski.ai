/** Slugi i minimalne wymagania pakietu premierowego (US31 · SEL-260). */
export const PREMIERE_POST_SLUGS = [
  'czy-maszyna-wie-co-mowi',
  'kiedy-chatbot-staje-sie-agentem',
  'ile-kosztuje-jedna-odpowiedz-ai',
] as const

export type PremierePostSlug = (typeof PREMIERE_POST_SLUGS)[number]

export const PORTRAIT_DISPLAY_REL = 'public/images/sebastian-portrait.webp'
export const PORTRAIT_SOURCE_REL = 'public/images/sebastian-portrait-1200.png'

export const MIN_PORTRAIT_PX = 1200
export const MIN_COVER_WIDTH_PX = 1600
export const MIN_COVER_HEIGHT_PX = 1200
