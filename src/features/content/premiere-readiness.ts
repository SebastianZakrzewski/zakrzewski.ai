import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { z } from 'zod'
import { authorProfile } from '../about/author-profile.ts'
import type { ValidatedPublishedPost } from './post-schema.ts'
import { readImageDimensionsFromFile } from './image-dimensions.ts'
import {
  MIN_COVER_HEIGHT_PX,
  MIN_COVER_WIDTH_PX,
  MIN_PORTRAIT_PX,
  PORTRAIT_DISPLAY_REL,
  PORTRAIT_SOURCE_REL,
  PREMIERE_POST_SLUGS,
  type PremierePostSlug,
} from './premiere-config.ts'

export type PremiereReadinessIssue = {
  code: string
  message: string
  field?: string
}

/** Markery placeholderów niedozwolone w publikacjach premierowych (AC31-N). */
export const PREMIERE_PLACEHOLDER_PATTERN =
  /\b(todo|fixme|tbd|lorem ipsum|placeholder|do uzupełnienia)\b/i

const objectPositionSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine((value) => !/[<>{}]/.test(value), {
    message: 'coverCrop musi być poprawną wartością CSS object-position',
  })

const emailSchema = z.string().email()

function issue(code: string, message: string, field?: string): PremiereReadinessIssue {
  return { code, message, field }
}

export function validateCoverDimensions(path: string, slug: string): PremiereReadinessIssue[] {
  const issues: PremiereReadinessIssue[] = []
  let dimensions
  try {
    dimensions = readImageDimensionsFromFile(path)
  } catch {
    return [issue('cover-dimensions', `Okładka wpisu ${slug}: nie można odczytać wymiarów pliku.`)]
  }
  if (dimensions.width < MIN_COVER_WIDTH_PX || dimensions.height < MIN_COVER_HEIGHT_PX) {
    issues.push(
      issue(
        'cover-dimensions',
        `Okładka wpisu ${slug} ma wymiary ${dimensions.width} × ${dimensions.height} px; wymagane minimum to ${MIN_COVER_WIDTH_PX} × ${MIN_COVER_HEIGHT_PX} px — wymień plik okładki.`,
        'cover.file',
      ),
    )
  }
  return issues
}

export function validatePortraitAssets(cwd: string): PremiereReadinessIssue[] {
  const issues: PremiereReadinessIssue[] = []
  const displayPath = resolve(cwd, PORTRAIT_DISPLAY_REL)
  const sourcePath = resolve(cwd, PORTRAIT_SOURCE_REL)

  if (!existsSync(displayPath)) {
    issues.push(
      issue('portrait-display', `Brak pliku portretu wyświetlanego: ${PORTRAIT_DISPLAY_REL}.`),
    )
  } else {
    try {
      const display = readImageDimensionsFromFile(displayPath)
      if (display.width < MIN_PORTRAIT_PX || display.height < MIN_PORTRAIT_PX) {
        issues.push(
          issue(
            'portrait-display',
            `Portret wyświetlany (${PORTRAIT_DISPLAY_REL}) ma ${display.width} × ${display.height} px; wymagane minimum to ${MIN_PORTRAIT_PX} × ${MIN_PORTRAIT_PX} px.`,
          ),
        )
      }
    } catch {
      issues.push(
        issue('portrait-display', `Nie można odczytać wymiarów portretu: ${PORTRAIT_DISPLAY_REL}.`),
      )
    }
  }

  if (existsSync(sourcePath)) {
    try {
      const source = readImageDimensionsFromFile(sourcePath)
      if (source.kind === 'svg') {
        issues.push(
          issue(
            'portrait-source',
            `Źródłowy portret rasterowy (${PORTRAIT_SOURCE_REL}) nie może być SVG — użyj studiafotografii min. ${MIN_PORTRAIT_PX} × ${MIN_PORTRAIT_PX} px.`,
          ),
        )
      } else if (source.width < MIN_PORTRAIT_PX || source.height < MIN_PORTRAIT_PX) {
        issues.push(
          issue(
            'portrait-source',
            `Źródłowy portret (${PORTRAIT_SOURCE_REL}) ma ${source.width} × ${source.height} px; wymagane minimum to ${MIN_PORTRAIT_PX} × ${MIN_PORTRAIT_PX} px.`,
          ),
        )
      }
    } catch {
      issues.push(
        issue('portrait-source', `Nie można odczytać wymiarów pliku ${PORTRAIT_SOURCE_REL}.`),
      )
    }
  }

  return issues
}

export function validateAuthorContact(
  email: string = authorProfile.email,
): PremiereReadinessIssue[] {
  const result = emailSchema.safeParse(email.trim())
  if (!result.success) {
    return [
      issue(
        'contact',
        'Brak zatwierdzonego publicznego kanału kontaktu — adres e-mail autora jest niepoprawny lub pusty.',
        'author.email',
      ),
    ]
  }
  return []
}

export function validatePremierePlaceholders(
  fullSource: string,
  slug: string,
): PremiereReadinessIssue[] {
  const match = PREMIERE_PLACEHOLDER_PATTERN.exec(fullSource)
  if (!match) return []
  return [
    issue(
      'content-placeholder',
      `Wpis ${slug} zawiera niedozwolony marker roboczy („${match[0]}”). Usuń placeholdery przed premierą.`,
    ),
  ]
}

export function validateJokeVariants(
  body: string,
  slug = 'czy-maszyna-wie-co-mowi',
): PremiereReadinessIssue[] {
  const hasOne = /wariant\s*1/i.test(body)
  const hasTwo = /wariant\s*2/i.test(body)
  if (hasOne && hasTwo) return []
  return [
    issue(
      'content-joke-variants',
      `Artykuł ${slug} musi zawierać jawne sekcje „Wariant 1” i „Wariant 2” (dwa konkretne żarty).`,
    ),
  ]
}

function validatePremierePostMetadata(
  post: ValidatedPublishedPost,
  postsDir: string,
): PremiereReadinessIssue[] {
  const issues: PremiereReadinessIssue[] = []
  const cover = post.cover

  if (!cover.alt.trim()) {
    issues.push(
      issue('cover-alt', `Wpis ${post.slug}: brak opisu alternatywnego okładki.`, 'cover.alt'),
    )
  }

  const rights = cover.rights
  if (!rights?.trim()) {
    issues.push(
      issue(
        'cover-rights',
        `Wpis ${post.slug}: brak atrybucji praw do okładki (pole cover.rights).`,
        'cover.rights',
      ),
    )
  }

  const cropResult = objectPositionSchema.safeParse(cover.coverCrop ?? '')
  if (!cropResult.success) {
    issues.push(
      issue(
        'cover-crop',
        `Wpis ${post.slug}: brak lub niepoprawny coverCrop (kadrowanie mobilne / object-position).`,
        'cover.coverCrop',
      ),
    )
  }

  const coverPath = join(postsDir, post.slug, cover.file)
  if (!existsSync(coverPath)) {
    issues.push(issue('cover-missing', `Wpis ${post.slug}: brak pliku okładki ${cover.file}.`))
  } else {
    issues.push(...validateCoverDimensions(coverPath, post.slug))
  }

  return issues
}

function validatePremiereContent(
  post: ValidatedPublishedPost,
  postsDir: string,
): PremiereReadinessIssue[] {
  const issues: PremiereReadinessIssue[] = []
  const bodyPath = join(postsDir, post.slug, 'index.mdx')
  const fullSource = readFileSync(bodyPath, 'utf8')
  const body = fullSource.toLowerCase()

  issues.push(...validatePremierePlaceholders(fullSource, post.slug))

  switch (post.slug as PremierePostSlug) {
    case 'czy-maszyna-wie-co-mowi':
      if (!post.sources.length) {
        issues.push(
          issue(
            'content-sources',
            'Artykuł o humorze wymaga zweryfikowanych źródeł (pole sources).',
          ),
        )
      }
      issues.push(...validateJokeVariants(fullSource, post.slug))
      break
    case 'kiedy-chatbot-staje-sie-agentem':
      if (post.format !== 'experiment' || post.series !== 'laboratory') {
        issues.push(
          issue(
            'content-lab',
            'Eksperyment premierowy musi mieć format experiment i serię laboratory.',
          ),
        )
      }
      if (post.experiment?.stage !== 'plan') {
        issues.push(
          issue(
            'content-lab-stage',
            'Eksperyment kalendarza pozostaje w etapie plan — bez fabrykowanych wyników.',
          ),
        )
      }
      if (!body.includes('kalendarz')) {
        issues.push(
          issue('content-calendar', 'Plan eksperymentu musi opisywać dostęp do kalendarza.'),
        )
      }
      if (!body.includes('kryterium') || !body.includes('metod') || !body.includes('warunk')) {
        issues.push(
          issue(
            'content-plan-sections',
            'Plan musi zawierać metodę, warunki prób i kryterium sukcesu.',
          ),
        )
      }
      break
    case 'ile-kosztuje-jedna-odpowiedz-ai':
      if (!body.includes('pln') && !body.includes('zł')) {
        issues.push(issue('content-cost-units', 'Artykuł o koszcie musi podać jednostki PLN.'))
      }
      if (!body.includes('usd') && !body.includes('$')) {
        issues.push(
          issue('content-cost-usd', 'Artykuł o koszcie musi podać stawki USD z cennika API.'),
        )
      }
      if (!/\d{4}-\d{2}-\d{2}/.test(body)) {
        issues.push(
          issue('content-cost-date', 'Artykuł o koszcie musi zawierać datę odniesienia rachunku.'),
        )
      }
      if (!body.includes('token')) {
        issues.push(
          issue(
            'content-cost-tokens',
            'Artykuł o koszcie musi rozłożyć rachunek na tokeny wejścia/wyjścia.',
          ),
        )
      }
      break
    default:
      break
  }

  return issues
}

export type PremiereReadinessOptions = {
  cwd?: string
  postsDir: string
  publicPosts: ValidatedPublishedPost[]
}

export function validatePremiereReadiness(
  options: PremiereReadinessOptions,
): PremiereReadinessIssue[] {
  const cwd = options.cwd ?? process.cwd()
  const bySlug = new Map(options.publicPosts.map((post) => [post.slug, post]))
  const issues: PremiereReadinessIssue[] = []

  issues.push(...validatePortraitAssets(cwd))
  issues.push(...validateAuthorContact())

  for (const slug of PREMIERE_POST_SLUGS) {
    const post = bySlug.get(slug)
    if (!post) {
      issues.push(issue('premiere-missing', `Brak opublikowanego wpisu premierowego: ${slug}.`))
      continue
    }
    issues.push(...validatePremierePostMetadata(post, options.postsDir))
    issues.push(...validatePremiereContent(post, options.postsDir))
  }

  const unexpectedPublic = options.publicPosts.filter(
    (post) => !PREMIERE_POST_SLUGS.includes(post.slug as PremierePostSlug),
  )
  if (unexpectedPublic.length > 0) {
    issues.push(
      issue(
        'premiere-catalog',
        `Nieoczekiwane publiczne wpisy poza pakietem premierowym: ${unexpectedPublic.map((p) => p.slug).join(', ')}.`,
      ),
    )
  }

  return issues
}

export function formatPremiereReadinessIssues(issues: PremiereReadinessIssue[]): string {
  return issues.map((item) => `• [${item.code}] ${item.message}`).join('\n')
}
