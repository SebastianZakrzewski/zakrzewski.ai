import ts from 'typescript'
import { contentIssue, type ContentIssue } from './content-error.ts'

type ScanState = {
  i: number
  source: string
}

function peek(state: ScanState): string {
  return state.source[state.i] ?? ''
}

function skipWhitespaceAndComments(state: ScanState): void {
  while (state.i < state.source.length) {
    const current = peek(state)
    const next = state.source[state.i + 1] ?? ''
    if (current === ' ' || current === '\t' || current === '\n' || current === '\r') {
      state.i += 1
      continue
    }
    if (current === '/' && next === '/') {
      state.i += 2
      while (state.i < state.source.length && peek(state) !== '\n') state.i += 1
      continue
    }
    if (current === '/' && next === '*') {
      state.i += 2
      while (
        state.i < state.source.length &&
        !(peek(state) === '*' && state.source[state.i + 1] === '/')
      ) {
        state.i += 1
      }
      state.i += 2
      continue
    }
    break
  }
}

function skipString(state: ScanState, quote: string): void {
  state.i += 1
  while (state.i < state.source.length) {
    const current = peek(state)
    if (current === '\\') {
      state.i += 2
      continue
    }
    state.i += 1
    if (current === quote) return
  }
}

function skipTemplate(state: ScanState): void {
  state.i += 1
  while (state.i < state.source.length) {
    const current = peek(state)
    if (current === '\\') {
      state.i += 2
      continue
    }
    if (current === '`') {
      state.i += 1
      return
    }
    if (current === '$' && state.source[state.i + 1] === '{') {
      state.i += 2
      skipBalanced(state, '{', '}')
      continue
    }
    state.i += 1
  }
}

function skipBalanced(state: ScanState, open: string, close: string): void {
  let depth = 1
  while (state.i < state.source.length && depth > 0) {
    const current = peek(state)
    if (current === '"' || current === "'") {
      skipString(state, current)
      continue
    }
    if (current === '`') {
      skipTemplate(state)
      continue
    }
    if (
      current === '/' &&
      (state.source[state.i + 1] === '/' || state.source[state.i + 1] === '*')
    ) {
      skipWhitespaceAndComments(state)
      continue
    }
    if (current === open) depth += 1
    if (current === close) depth -= 1
    state.i += 1
  }
}

function isIdentChar(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char)
}

function findPostExport(source: string): { start: number; valueStart: number } | { error: string } {
  const state: ScanState = { i: 0, source }
  let found: { start: number; valueStart: number } | undefined

  while (state.i < source.length) {
    const current = peek(state)
    if (current === '"' || current === "'") {
      skipString(state, current)
      continue
    }
    if (current === '`') {
      skipTemplate(state)
      continue
    }
    if (current === '/' && (source[state.i + 1] === '/' || source[state.i + 1] === '*')) {
      skipWhitespaceAndComments(state)
      continue
    }

    if (
      source.startsWith('export', state.i) &&
      !isIdentChar(source[state.i - 1] ?? '') &&
      !isIdentChar(source[state.i + 6] ?? '')
    ) {
      const start = state.i
      state.i += 6
      skipWhitespaceAndComments(state)
      if (source.startsWith('const', state.i) && !isIdentChar(source[state.i + 5] ?? '')) {
        state.i += 5
        skipWhitespaceAndComments(state)
        if (source.startsWith('post', state.i) && !isIdentChar(source[state.i + 4] ?? '')) {
          state.i += 4
          skipWhitespaceAndComments(state)
          if (peek(state) === '=') {
            state.i += 1
            skipWhitespaceAndComments(state)
            if (found) return { error: 'dozwolona jest jedna deklaracja post' }
            found = { start, valueStart: state.i }
            continue
          }
        }
      }
      state.i = start + 6
      continue
    }

    state.i += 1
  }

  if (!found) return { error: 'wymagany jest nazwany eksport post' }
  return found
}

function extractInitializer(source: string, valueStart: number): string | undefined {
  const state: ScanState = { i: valueStart, source }
  skipWhitespaceAndComments(state)
  if (peek(state) !== '{') return undefined
  const start = state.i
  state.i += 1
  skipBalanced(state, '{', '}')
  return source.slice(start, state.i)
}

const FORBIDDEN_METADATA_KEYS = new Set(['__proto__', 'prototype', 'constructor'])

function propertyName(name: ts.PropertyName): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name))
    return name.text
  return undefined
}

function assertAllowedMetadataKey(key: string): void {
  if (FORBIDDEN_METADATA_KEYS.has(key)) throw new Error('forbidden-key')
}

function literalFromNode(node: ts.Expression): unknown {
  if (ts.isParenthesizedExpression(node)) return literalFromNode(node.expression)
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (node.kind === ts.SyntaxKind.NullKeyword) return null
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
    const inner = literalFromNode(node.operand)
    if (typeof inner === 'number') return -inner
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((element) => {
      if (ts.isSpreadElement(element) || ts.isOmittedExpression(element)) {
        throw new Error('literal')
      }
      return literalFromNode(element)
    })
  }
  if (ts.isObjectLiteralExpression(node)) {
    const result = Object.create(null) as Record<string, unknown>
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property)) throw new Error('literal')
      const key = propertyName(property.name)
      if (!key) throw new Error('literal')
      assertAllowedMetadataKey(key)
      result[key] = literalFromNode(property.initializer)
    }
    return result
  }
  throw new Error('literal')
}

export function parsePostDeclaration(
  source: string,
  file: string,
): { data: Record<string, unknown> } | { issues: ContentIssue[] } {
  const located = findPostExport(source)
  if ('error' in located) {
    return { issues: [contentIssue(file, 'post', located.error)] }
  }

  const initializer = extractInitializer(source, located.valueStart)
  if (!initializer) {
    return {
      issues: [
        contentIssue(file, 'post', 'metadane muszą być literałem obiektu bez wykonywania MDX'),
      ],
    }
  }

  const sourceFile = ts.createSourceFile(
    'post-meta.ts',
    `const post = ${initializer}`,
    ts.ScriptTarget.ES2022,
    true,
  )
  const statement = sourceFile.statements[0]
  if (!statement || !ts.isVariableStatement(statement)) {
    return { issues: [contentIssue(file, 'post', 'nie udało się odczytać deklaracji metadanych')] }
  }
  const declaration = statement.declarationList.declarations[0]
  if (!declaration?.initializer) {
    return { issues: [contentIssue(file, 'post', 'nie udało się odczytać deklaracji metadanych')] }
  }

  try {
    const data = literalFromNode(declaration.initializer)
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { issues: [contentIssue(file, 'post', 'metadane muszą być literałem obiektu')] }
    }
    return { data: data as Record<string, unknown> }
  } catch (error) {
    if (error instanceof Error && error.message === 'forbidden-key') {
      return {
        issues: [
          contentIssue(
            file,
            'post',
            'metadane nie mogą zawierać kluczy __proto__, prototype ani constructor',
          ),
        ],
      }
    }
    return {
      issues: [
        contentIssue(
          file,
          'post',
          'metadane mogą zawierać wyłącznie literały danych bez wywołań, zmiennych i wyliczeń',
        ),
      ],
    }
  }
}
