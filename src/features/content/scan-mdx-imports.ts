import { contentIssue, type ContentIssue } from './content-error.ts'

const IMPORT_FROM = /^\s*import\s+(?:type\s+)?(?:[\w*{}\s,$]+)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/
const IMPORT_SIDE_EFFECT = /^\s*import\s+['"]([^'"]+)['"]\s*;?\s*$/
const EXPORT_FROM = /^\s*export\s+(?:type\s+)?(?:\*|\{[^}]*\})\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/
const DYNAMIC_IMPORT = /\bimport\s*\(/

function stripFencedCode(source: string): string {
  return source.replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, ' '))
}

export function scanMdxImports(
  source: string,
  file: string,
): { specifiers: string[]; issues: ContentIssue[] } {
  const issues: ContentIssue[] = []
  const specifiers: string[] = []
  const scanned = stripFencedCode(source)

  if (DYNAMIC_IMPORT.test(scanned)) {
    issues.push(contentIssue(file, 'import', 'dynamiczny import jest niedozwolony'))
  }

  for (const line of scanned.split('\n')) {
    const match =
      line.match(IMPORT_FROM) ?? line.match(IMPORT_SIDE_EFFECT) ?? line.match(EXPORT_FROM)
    if (!match?.[1]) continue
    specifiers.push(match[1])
  }

  return { specifiers, issues }
}
