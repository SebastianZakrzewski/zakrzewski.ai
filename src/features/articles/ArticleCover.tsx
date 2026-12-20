import styles from './article.module.css'

type ArticleCoverProps = {
  slug: string
  file: string
  alt: string
  src: string
  coverCrop?: string
}

export function ArticleCover({ slug, file, alt, src, coverCrop }: ArticleCoverProps) {
  return (
    <figure className={styles.cover} data-testid="article-cover">
      <div
        className={styles.coverFrame}
        data-testid="article-cover-frame"
        data-slug={slug}
        data-file={file}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- statyczna okładka z public/posts */}
        <img
          className={styles.coverImage}
          src={src}
          alt={alt}
          decoding="async"
          style={coverCrop ? { objectPosition: coverCrop } : undefined}
        />
      </div>
      <figcaption className={styles.coverCaption}>{alt}</figcaption>
    </figure>
  )
}
