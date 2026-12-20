import { ArticleCard } from '@/components/ArticleCard.tsx'
import cardStyles from '@/components/ArticleCard.module.css'
import shellStyles from '../../app/page-shell.module.css'
import { getLabSeriesView } from './lab-series.server.ts'
import { LabFeaturedExperiment } from './LabFeaturedExperiment.tsx'
import { LAB_PANORAMA_ALT, LAB_PANORAMA_SRC } from './lab-panorama.ts'
import styles from './LaboratorySeriesPage.module.css'

const INTRO =
  'Eksperymentuję ze sztuczną inteligencją, automatyzacją i nowymi technologiami. Buduję, testuję i dzielę się wynikami.'

export function LaboratorySeriesPage() {
  const { featured, more } = getLabSeriesView()

  return (
    <main id="tresc" tabIndex={-1} className={shellStyles.page}>
      <h1>Laboratorium</h1>
      <p className={styles.intro} data-testid="lab-intro">
        {INTRO}
      </p>
      <figure className={styles.panorama} data-testid="lab-panorama">
        <img
          className={styles.panoramaImage}
          src={LAB_PANORAMA_SRC}
          alt={LAB_PANORAMA_ALT}
          width={2150}
          height={1000}
          decoding="async"
        />
      </figure>

      {featured ? (
        <section className={styles.section} data-testid="lab-featured-section">
          <h2 className={styles.sectionTitle} data-testid="lab-featured-heading">
            Najnowszy eksperyment
          </h2>
          <LabFeaturedExperiment experiment={featured} />
        </section>
      ) : null}

      {more.length > 0 ? (
        <section
          className={styles.section}
          data-testid={featured ? 'lab-more-section' : 'lab-series-list'}
          aria-labelledby={featured ? 'lab-more-heading' : undefined}
        >
          {featured ? (
            <h2
              id="lab-more-heading"
              className={styles.sectionTitle}
              data-testid="lab-more-heading"
            >
              Więcej z laboratorium
            </h2>
          ) : null}
          <div className={`z-lab ${cardStyles.grid}`} data-count={String(more.length)}>
            {more.map((card) => (
              <ArticleCard key={card.slug} card={card} />
            ))}
          </div>
        </section>
      ) : null}

      {featured === null && more.length === 0 ? (
        <p className={styles.empty} data-testid="lab-empty">
          Nie ma jeszcze publikacji w tej sekcji.
        </p>
      ) : null}
    </main>
  )
}
