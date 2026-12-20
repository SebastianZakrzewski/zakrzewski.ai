import ts from 'typescript'
import { contentIssue, type ContentIssue } from './content-error.ts'

const FORBIDDEN_MODULE_RULE = 'dozwolone są wyłącznie lokalne importy z katalogu wpisu'

function stripFencedCode(source: string): string {
  return source.replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, ' '))
}

export function moduleSourceForImportScan(source: string): string {
  const stripped = stripFencedCode(source)
  const markdownIndex = stripped.search(/\n#{1,6}\s/)
  return markdownIndex >= 0 ? stripped.slice(0, markdownIndex) : stripped
}

function collectModuleSpecifiers(source: string): {
  specifiers: string[]
  hasDynamicImport: boolean
  hasRequireCall: boolean
  parseFailed: boolean
} {
  const specifiers: string[] = []
  let hasDynamicImport = false
  let hasRequireCall = false

  const sourceFile = ts.createSourceFile(
    'post.mdx',
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  )

  const parseDiagnostics = (
    sourceFile as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] }
  ).parseDiagnostics
  const parseFailed = Boolean(parseDiagnostics && parseDiagnostics.length > 0)

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) {
      if (node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
        specifiers.push(node.moduleSpecifier.text)
      } else {
        hasDynamicImport = true
      }
    }

    if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      if (ts.isStringLiteralLike(node.moduleSpecifier)) {
        specifiers.push(node.moduleSpecifier.text)
      } else {
        hasDynamicImport = true
      }
    }

    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        hasDynamicImport = true
      }
      if (ts.isIdentifier(node.expression) && node.expression.text === 'require') {
        hasRequireCall = true
      }
    }

    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      if (
        node.moduleReference.expression &&
        ts.isStringLiteralLike(node.moduleReference.expression)
      ) {
        specifiers.push(node.moduleReference.expression.text)
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(sourceFile)

  return { specifiers, hasDynamicImport, hasRequireCall, parseFailed }
}

export function scanMdxImports(
  source: string,
  file: string,
): { specifiers: string[]; issues: ContentIssue[] } {
  const issues: ContentIssue[] = []
  const moduleSource = moduleSourceForImportScan(source)
  const { specifiers, hasDynamicImport, hasRequireCall, parseFailed } =
    collectModuleSpecifiers(moduleSource)

  if (parseFailed) {
    issues.push(
      contentIssue(
        file,
        'import',
        'nie udało się bezpiecznie przeanalizować importów modułu; wydanie zatrzymane',
      ),
    )
  }

  if (hasDynamicImport) {
    issues.push(contentIssue(file, 'import', 'dynamiczny import jest niedozwolony'))
  }

  if (hasRequireCall) {
    issues.push(contentIssue(file, 'import', 'wywołanie require jest niedozwolone'))
  }

  return { specifiers, issues }
}

export function foreignImportIssue(file: string): ContentIssue {
  return contentIssue(file, 'import', FORBIDDEN_MODULE_RULE)
}

export function isLocalModuleSpecifier(specifier: string): boolean {
  return specifier.startsWith('./') || specifier.startsWith('../')
}
