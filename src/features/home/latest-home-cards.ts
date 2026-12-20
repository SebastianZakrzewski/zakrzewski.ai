import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import type { PostCard } from '@/features/content/to-card.ts'

const HOME_LATEST_COUNT = 3

export function latestHomePostCards(): PostCard[] {
  return listPublicPostCards().slice(0, HOME_LATEST_COUNT)
}
