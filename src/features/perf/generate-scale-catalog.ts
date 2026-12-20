import { copyFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const COVER_FILE = 'okladka.webp'

function words(count: number): string {
  return Array.from({ length: count }, (_, index) => `slowo${index}`).join(' ')
}

export type WriteScalePostOptions = {
  slug: string
  title: string
  publishedAt: string
  bodyWordCount?: number
  uniqueToken: string
}

export function writeScalePublishedPost(
  postsDir: string,
  coverSource: string,
  options: WriteScalePostOptions,
): void {
  const dir = join(postsDir, options.slug)
  mkdirSync(dir, { recursive: true })
  copyFileSync(coverSource, join(dir, COVER_FILE))
  const bodyWords = options.bodyWordCount ?? 48
  writeFileSync(
    join(dir, 'index.mdx'),
    `export const post = {
  status: 'published',
  title: ${JSON.stringify(options.title)},
  lead: 'Lead katalogu skali ${options.slug}.',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'explainer',
  tags: ['skala-us25', '${options.uniqueToken}'],
  publishedAt: '${options.publishedAt}',
  cover: { file: '${COVER_FILE}', alt: 'Okładka ${options.slug}.' },
}

${words(bodyWords)}

Token wyszukiwania: ${options.uniqueToken}
`,
    'utf8',
  )
}

export function populateScaleCatalog(
  postsDir: string,
  count: number,
  options: {
    coverSource: string
    t05PublicFixtureDir?: string
    uniqueToken: string
  },
): string[] {
  mkdirSync(postsDir, { recursive: true })
  if (count === 3 && options.t05PublicFixtureDir) {
    const names = ['publikacja-alfa', 'publikacja-beta', 'publikacja-gamma']
    for (const name of names) {
      cpSync(join(options.t05PublicFixtureDir, name), join(postsDir, name), { recursive: true })
    }
    return names
  }

  const slugs: string[] = []
  for (let index = 0; index < count; index += 1) {
    const slug = `skala-${String(index + 1).padStart(4, '0')}`
    slugs.push(slug)
    writeScalePublishedPost(postsDir, options.coverSource, {
      slug,
      title: `Wpis skali ${index + 1} US25`,
      publishedAt: `2026-01-${String((index % 28) + 1).padStart(2, '0')}`,
      bodyWordCount: 40 + (index % 17),
      uniqueToken: `${options.uniqueToken}-${index}`,
    })
  }
  return slugs
}
