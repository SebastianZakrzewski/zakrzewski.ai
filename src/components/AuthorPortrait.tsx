import styles from './AuthorPortrait.module.css'

export const AUTHOR_PORTRAIT_SRC = '/images/sebastian-portrait.svg'

type AuthorPortraitProps = {
  testId: string
  className?: string
  /** Piksele wyświetlania (atrybuty width/height ograniczają układ przed CSS). */
  displaySizePx?: number
}

export function AuthorPortrait({ testId, className, displaySizePx }: AuthorPortraitProps) {
  const classes = className ? `${styles.portrait} ${className}` : styles.portrait
  return (
    <img
      className={classes}
      src={AUTHOR_PORTRAIT_SRC}
      alt="Sebastian Zakrzewski"
      width={displaySizePx}
      height={displaySizePx}
      decoding="async"
      data-testid={testId}
    />
  )
}
