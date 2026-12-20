import { publicPosts, readingMinutesBySlug } from '../content/generated/content-build.ts'
import { buildLabSeriesView } from './build-lab-series-view.ts'

export function getLabSeriesView() {
  return buildLabSeriesView(publicPosts, readingMinutesBySlug)
}
