import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound, unauthorized } from 'next/navigation'
import { checkPreviewAccess } from '@/features/content/preview-access.server.ts'
import { requirePreviewPost } from '@/features/content/preview-posts.server.ts'
import styles from '../../../page-shell.module.css'

type PageProps = {
  params: Promise<{ slug: string }>
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const access = checkPreviewAccess(await headers())
  if (!access.allowed) {
    return {
      title: 'Podgląd niedostępny · zakrzewski.ai',
      robots: { index: false, follow: false },
    }
  }
  const { slug } = await params
  try {
    const entry = requirePreviewPost(slug)
    return {
      title: `Podgląd: ${entry.title} · zakrzewski.ai`,
      robots: { index: false, follow: false },
    }
  } catch {
    return {
      title: 'Podgląd niedostępny · zakrzewski.ai',
      robots: { index: false, follow: false },
    }
  }
}

export default async function PreviewArticlePage({ params }: PageProps) {
  const access = checkPreviewAccess(await headers())
  if (!access.allowed) unauthorized()

  const { slug } = await params
  let entry
  try {
    entry = requirePreviewPost(slug)
  } catch {
    notFound()
  }

  const Content = entry.Component
  const illustration = entry.cover ? `/podglad/zasoby/${slug}/${entry.cover.file}` : undefined
  return (
    <main id="tresc" tabIndex={-1} className={styles.page} data-preview="draft-article">
      <p>
        <strong>Podgląd autora</strong> — treść nie jest publiczna.
      </p>
      <article>
        <h1>{entry.title}</h1>
        {illustration ? (
          <p>
            {/* eslint-disable-next-line @next/next/no-img-element -- podgląd autora serwuje plik spoza public/ */}
            <img src={illustration} alt={entry.cover?.alt ?? ''} data-testid="draft-cover" />
          </p>
        ) : null}
        <Content />
      </article>
    </main>
  )
}
