import { fromMarkdown } from 'mdast-util-from-markdown'
import { mdxFromMarkdown } from 'mdast-util-mdx'
import { mdxjs } from 'micromark-extension-mdxjs'
import ts from 'typescript'
import { visit } from 'unist-util-visit'
import { contentIssue, type ContentIssue } from './content-error.ts'

const FORBIDDEN_MODULE_RULE = 'dozwolone są wyłącznie lokalne importy z katalogu wpisu'

const MdxJavascriptSnippetNode = new Set([
  'mdxjsEsm',
  'mdxFlowExpression',
  'mdxTextExpression',
  'mdxJsxAttributeValueExpression',
])

/** Markdown paragraph lines that imply executable module access outside fenced code. */
function paragraphImpliesModuleAccess(line: string): boolean {
  return (
    /^(?:void\s+)?import\s*\(/.test(line) ||
    /^require\s*\(/.test(line) ||
    /^const\s+[\w$]+\s*=\s*require\s*\(/.test(line)
  )
}

function isParagraphTextNode(
  node: unknown,
  parent: unknown,
): node is { type: 'text'; value: string } {
  return (
    typeof node === 'object' &&
    node !== null &&
    'type' in node &&
    (node as { type: string }).type === 'text' &&
    'value' in node &&
    typeof (node as { value: unknown }).value === 'string' &&
    typeof parent === 'object' &&
    parent !== null &&
    'type' in parent &&
    (parent as { type: string }).type === 'paragraph'
  )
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
    'snippet.mjs',
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.JS,
  )

  const parseDiagnostics = (
    sourceFile as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] }
  ).parseDiagnostics
  const parseFailed = Boolean(parseDiagnostics && parseDiagnostics.length > 0)

  const visitNode = (node: ts.Node): void => {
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

    ts.forEachChild(node, visitNode)
  }

  visitNode(sourceFile)

  return { specifiers, hasDynamicImport, hasRequireCall, parseFailed }
}

function mergeScanResults(
  into: ReturnType<typeof collectModuleSpecifiers>,
  part: ReturnType<typeof collectModuleSpecifiers>,
): void {
  into.specifiers.push(...part.specifiers)
  into.hasDynamicImport ||= part.hasDynamicImport
  into.hasRequireCall ||= part.hasRequireCall
  into.parseFailed ||= part.parseFailed
}

function scanLiveJavascriptInMdx(source: string): ReturnType<typeof collectModuleSpecifiers> {
  const merged = {
    specifiers: [] as string[],
    hasDynamicImport: false,
    hasRequireCall: false,
    parseFailed: false,
  }

  let tree
  try {
    tree = fromMarkdown(source, {
      extensions: [mdxjs()],
      mdastExtensions: mdxFromMarkdown(),
    })
  } catch {
    return { ...merged, parseFailed: true }
  }

  visit(tree, (node, _index, parent) => {
    if (node.type === 'code') {
      return
    }

    if (isParagraphTextNode(node, parent)) {
      const line = node.value.trim()
      if (paragraphImpliesModuleAccess(line)) {
        mergeScanResults(merged, collectModuleSpecifiers(line))
      }
      return
    }

    if (!MdxJavascriptSnippetNode.has(node.type)) {
      return
    }

    const snippet =
      'value' in node && typeof (node as { value: unknown }).value === 'string'
        ? (node as { value: string }).value
        : ''
    if (!snippet.trim()) {
      return
    }

    mergeScanResults(merged, collectModuleSpecifiers(snippet))
  })

  return merged
}

export function scanMdxImports(
  source: string,
  file: string,
): { specifiers: string[]; issues: ContentIssue[] } {
  const issues: ContentIssue[] = []
  const { specifiers, hasDynamicImport, hasRequireCall, parseFailed } =
    scanLiveJavascriptInMdx(source)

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
