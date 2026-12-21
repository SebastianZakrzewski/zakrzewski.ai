import styles from './AuthorPortrait.module.css'

export const AUTHOR_PORTRAIT_SRC = '/images/sebastian-portrait.webp'

const DEFAULT_DISPLAY_SIZE_PX = 600

type AuthorPortraitProps = {
  testId: string
  className?: string
  /** Piksele wyświetlania (atrybuty width/height ograniczają układ przed CSS). Domyślnie 600×600 (N08). */
  displaySizePx?: number
}

export function AuthorPortrait({ testId, className, displaySizePx }: AuthorPortraitProps) {
  const size = displaySizePx ?? DEFAULT_DISPLAY_SIZE_PX
  const classes = className ? `${styles.portrait} ${className}` : styles.portrait
  return (
    <img
      className={classes}
      src={AUTHOR_PORTRAIT_SRC}
      alt="Sebastian Zakrzewski"
      width={size}
      height={size}
      decoding="async"
      data-testid={testId}
    />
  )
}
