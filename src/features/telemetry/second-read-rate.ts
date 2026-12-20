export type SecondReadRateInput = {
  measurableViewsWithRecommendations: number
  confirmedRelatedOpens: number
}

export type SecondReadRateResult = {
  numerator: number
  denominator: number
  /** Ułamek 0–1 albo null przy mianowniku zerowym (nigdy NaN). */
  rate: number | null
  /** Tekst raportu: np. „50%” albo „brak danych”. */
  reportLabel: string
}

export function computeSecondReadRate(input: SecondReadRateInput): SecondReadRateResult {
  const numerator = Math.max(0, Math.floor(input.confirmedRelatedOpens))
  const denominator = Math.max(0, Math.floor(input.measurableViewsWithRecommendations))

  if (denominator === 0) {
    return {
      numerator,
      denominator: 0,
      rate: null,
      reportLabel: 'brak danych',
    }
  }

  const rate = numerator / denominator
  const percent = Math.round(rate * 100)
  return {
    numerator,
    denominator,
    rate,
    reportLabel: `${percent}%`,
  }
}

/** Agregacja z listy zdarzeń view_post (z rekomendacjami) i related_open. */
export function aggregateSecondReadFromEvents(
  events: {
    name: string
    props?: Record<string, unknown>
  }[],
): SecondReadRateResult {
  let measurableViews = 0
  let relatedOpens = 0

  for (const event of events) {
    if (event.name === 'view_post' && event.props?.hasRecommendations === true) {
      measurableViews += 1
    }
    if (event.name === 'related_open') {
      relatedOpens += 1
    }
  }

  return computeSecondReadRate({
    measurableViewsWithRecommendations: measurableViews,
    confirmedRelatedOpens: relatedOpens,
  })
}
