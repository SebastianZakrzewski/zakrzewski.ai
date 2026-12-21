import Link from 'next/link'
import { ArticleCard } from '@/components/ArticleCard.tsx'
import type { PostCard } from '@/features/content/to-card.ts'
import { latestHomePostCards } from './latest-home-cards.ts'
import styles from './HomeLatestPosts.module.css'

type HomeLatestPostsProps = {
  cards?: PostCard[]
}

export function HomeLatestPosts({ cards }: HomeLatestPostsProps) {
  const latest = cards ?? latestHomePostCards()
  if (latest.length === 0) return null

  const [featured, ...secondary] = latest

  return (
    <section
      className={styles.section}
      aria-labelledby="najnowsze-artykuly"
      data-testid="home-latest-posts"
    >
      <div className={styles.header}>
        <h2 id="najnowsze-artykuly" className={styles.heading}>
          Najnowsze artykuły
        </h2>
        <Link className={styles.archiveLink} href="/artykuly">
          Wszystkie artykuły <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className={styles.grid} data-layout="1+2">
        {featured ? (
          <div className={styles.featured} data-testid="home-featured-card">
            <ArticleCard card={featured} layout="stack" variant="home" />
          </div>
        ) : null}
        {secondary.length > 0 ? (
          <section
            className={styles.secondaryColumn}
            data-testid="home-secondary-cards"
            aria-label="Kolejne artykuły"
          >
            {secondary.map((card) => (
              <div key={card.slug} className={styles.secondary}>
                <ArticleCard card={card} layout="horizontal" variant="home" />
              </div>
            ))}
          </section>
        ) : null}
      </div>
    </section>
  )
}
