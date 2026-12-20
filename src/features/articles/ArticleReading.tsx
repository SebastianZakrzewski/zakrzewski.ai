import type { ComponentType } from 'react'
import Link from 'next/link'
import { AuthorPortrait } from '@/components/AuthorPortrait.tsx'
import type { TocEntry } from '@/features/content/extract-mdx-headings.ts'
import { publicCoverUrl } from '@/features/content/public-cover-url.ts'
import { postHref } from '@/features/content/post-href.ts'
import { absoluteUrl } from '@/features/seo/site-url.ts'
import type { ValidatedPublishedPost } from '@/features/content/post-schema.ts'
import type { PostCard } from '@/features/content/to-card.ts'
import { ArticleShare } from './ArticleShare.tsx'
import { ArticleCover } from './ArticleCover.tsx'
import { ArticleReadAlso } from './ArticleReadAlso.tsx'
import { ArticleSources } from './ArticleSources.tsx'
import { experimentStatusLabel } from '@/features/lab/experiment-labels.ts'
import { ArticleTableOfContents } from './ArticleTableOfContents.tsx'
import { articleTopicLabel } from './article-topic-label.ts'
import { ArticleExperimentNarrative } from './ArticleExperimentNarrative.tsx'
import { ArticleExperimentSummary } from './ArticleExperimentSummary.tsx'
import { createArticleMdxComponents } from './create-article-mdx-components.tsx'
import { formatPostDate } from './format-post-date.ts'
import styles from './article.module.css'

const AUTHOR_NAME = 'Sebastian Zakrzewski'

type ArticleReadingProps = {
  slug: string
  post: ValidatedPublishedPost
  minutes: number
  toc: TocEntry[]
  readAlso: PostCard[]
  // MDX default export przyjmuje mapowanie komponentów nagłówków.
  Content: ComponentType<{ components?: Record<string, unknown> }>
}

export function ArticleReading({
  slug,
  post,
  minutes,
  toc,
  readAlso,
  Content,
}: ArticleReadingProps) {
  const mdxComponents = createArticleMdxComponents(toc)
  const coverSrc = publicCoverUrl(slug, post.cover.file)
  const shareUrl = absoluteUrl(postHref(slug))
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
      <header className={styles.header} data-testid="article-reading-header">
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
        {post.experiment ? <ArticleExperimentSummary experiment={post.experiment} /> : null}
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
          <div className={styles.bylineMain}>
            <Link className={styles.authorLink} href="/o-mnie" data-telemetry-author="from-article">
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
          <ArticleShare shareUrl={shareUrl} title={post.title} />
        </div>
      </header>

      <ArticleCover
        slug={slug}
        file={post.cover.file}
        alt={post.cover.alt}
        src={coverSrc}
        coverCrop={post.cover.coverCrop}
      />

      <ArticleTableOfContents entries={toc} />

      <div className={styles.body} data-testid="article-reading-body">
        <Content components={mdxComponents} />
      </div>

      {post.experiment?.stage === 'results' ? (
        <ArticleExperimentNarrative experiment={post.experiment} />
      ) : null}

      <ArticleSources sources={post.sources} />

      <ArticleReadAlso sourceSlug={slug} cards={readAlso} />
    </article>
  )
}
