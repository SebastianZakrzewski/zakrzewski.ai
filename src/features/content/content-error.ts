export type ContentIssue = {
  file: string
  field: string
  rule: string
}

export class ContentValidationError extends Error {
  readonly issues: ContentIssue[]

  constructor(issues: ContentIssue[]) {
    super(formatContentIssues(issues))
    this.name = 'ContentValidationError'
    this.issues = issues
  }
}

export function formatContentIssue(issue: ContentIssue): string {
  return `${issue.file}: pole ${issue.field}; reguła: ${issue.rule}`
}

export function formatContentIssues(issues: ContentIssue[]): string {
  return issues.map(formatContentIssue).join('\n')
}

export function contentIssue(file: string, field: string, rule: string): ContentIssue {
  return { file, field, rule }
}
