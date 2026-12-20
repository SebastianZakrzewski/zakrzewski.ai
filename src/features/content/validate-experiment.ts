import { contentIssue, type ContentIssue } from './content-error.ts'

export const EXPERIMENT_COMPARISON_TAG = '<ExperimentComparison'

export function validateExperimentResultsBody(source: string, file: string): ContentIssue[] {
  const exportEnd = source.indexOf('\n}\n')
  const body = exportEnd === -1 ? '' : source.slice(exportEnd + 3)
  if (!body.includes(EXPERIMENT_COMPARISON_TAG)) {
    return [
      contentIssue(
        file,
        'experiment.observations',
        'etap results wymaga porównania oczekiwań i obserwacji w treści (komponent ExperimentComparison)',
      ),
    ]
  }
  return []
}

export function validateExperimentResultsDates(
  file: string,
  publishedAt: string,
  updatedAt: string | undefined,
  resultsDate: string,
  today: string,
): ContentIssue[] {
  const issues: ContentIssue[] = []
  if (!updatedAt) {
    issues.push(
      contentIssue(
        file,
        'updatedAt',
        'publikacja wyników eksperymentu wymaga daty aktualizacji wpisu',
      ),
    )
  }
  if (resultsDate < publishedAt) {
    issues.push(
      contentIssue(
        file,
        'experiment.resultsDate',
        'data wyników nie może być wcześniejsza niż data pierwszej publikacji',
      ),
    )
  }
  if (updatedAt && resultsDate > updatedAt) {
    issues.push(
      contentIssue(
        file,
        'experiment.resultsDate',
        'data wyników nie może być późniejsza niż data aktualizacji wpisu',
      ),
    )
  }
  if (resultsDate > today) {
    issues.push(
      contentIssue(file, 'experiment.resultsDate', 'przyszła data wyników zatrzymuje wydanie'),
    )
  }
  return issues
}
