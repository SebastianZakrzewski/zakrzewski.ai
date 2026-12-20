import type { ComponentType } from 'react'
import Link from 'next/link'
import { AuthorPortrait } from '@/components/AuthorPortrait.tsx'
import { publicCoverUrl } from '@/features/content/public-cover-url.ts'
import { postHref } from '@/features/content/post-href.ts'
import type { ValidatedPublishedPost } from '@/features/content/post-schema.ts'
import { ArticleCover } from './ArticleCover.tsx'
import { ArticleSources } from './ArticleSources.tsx'
import { experimentStatusLabel } from '@/features/lab/experiment-labels.ts'
import { articleTopicLabel } from './article-topic-label.ts'
import { formatPostDate } from './format-post-date.ts'
import styles from './article.module.css'

const AUTHOR_NAME = 'Sebastian Zakrzewski'

type ArticleReadingProps = {
  slug: string
  post: ValidatedPublishedPost
  minutes: number
  Content: ComponentType
}

export function ArticleReading({ slug, post, minutes, Content }: ArticleReadingProps) {
  const coverSrc = publicCoverUrl(slug, post.cover.file)
  const publishedLabel = formatPostDate(post.publishedAt)
  const updatedLabel = post.updatedAt ? formatPostDate(post.updatedAt) : undefined
  const experimentPlan = post.format === 'experiment' && post.experiment?.stage === 'plan'
  const experimentStageLabel =
    post.experiment?.stage !== undefined ? experimentStatusLabel(post.experiment.stage) : undefined

  return (
    <article
      className={styles.article}
      data-slug={slug}
      data-href={postHref(slug)}
      data-testid="article-reading"
    >
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          <span className={styles.topic}>{articleTopicLabel(post)}</span>
          {experimentStageLabel ? (
            <>
              <span aria-hidden="true"> · </span>
              <span data-testid="article-experiment-status">{experimentStageLabel}</span>
            </>
          ) : null}
          <span aria-hidden="true"> · </span>
          <span data-testid="article-reading-minutes" data-minutes={String(minutes)}>
            {minutes} min czytania
          </span>
        </p>
        <h1 className={styles.title}>{post.title}</h1>
        {post.experiment?.question ? (
          <p className={styles.researchQuestion} data-testid="article-research-question">
            {post.experiment.question}
          </p>
        ) : null}
        <p className={styles.lead}>{post.lead}</p>
        {experimentPlan ? (
          <p className={styles.planNote} data-testid="article-plan-note">
            Ten opis to plan badania — wyniki powstaną dopiero po przeprowadzeniu prób.
          </p>
        ) : null}
        <div className={styles.byline} data-testid="article-byline">
          <Link className={styles.authorLink} href="/o-mnie">
            <AuthorPortrait
              testId="article-author-portrait"
              className={styles.authorPortrait}
              displaySizePx={56}
            />
            <span className={styles.authorName}>{AUTHOR_NAME}</span>
          </Link>
          <p className={styles.dates}>
            <time
              className={styles.publishedAt}
              dateTime={post.publishedAt}
              data-testid="article-published-date"
            >
              Opublikowano {publishedLabel}
            </time>
            {updatedLabel ? (
              <time
                className={styles.updatedAt}
                dateTime={post.updatedAt}
                data-testid="article-updated-date"
              >
                Zaktualizowano {updatedLabel}
              </time>
            ) : null}
          </p>
        </div>
      </header>

      <ArticleCover slug={slug} file={post.cover.file} alt={post.cover.alt} src={coverSrc} />

      <div className={styles.body}>
        <Content />
      </div>

      <ArticleSources sources={post.sources} />
    </article>
  )
}
