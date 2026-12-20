import cardStyles from '@/components/ArticleCard.module.css'
import styles from './archive.module.css'

const SKELETON_CARD_COUNT = 6

export function ArchiveSkeleton() {
  return (
    <div
      className={`z-archive ${cardStyles.grid} ${styles.gridReset}`}
      data-testid="archive-skeleton"
      aria-hidden="true"
    >
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <div key={index} className={cardStyles.card} aria-hidden="true" data-skeleton="true">
          <span className={cardStyles.media} />
          <span className={cardStyles.copy}>
            <span className={styles.skeletonLine} />
            <span className={styles.skeletonLineShort} />
          </span>
        </div>
      ))}
    </div>
  )
}
