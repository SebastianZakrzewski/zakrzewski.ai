import { readdirSync } from 'node:fs'
// Until the S1 validator is available, keep all editorial sources out of builds.
if (readdirSync('content/posts').some((name) => name !== '.gitkeep')) {
  throw new Error('Publikacje wymagają walidatora MDX z US01–US03.')
}
