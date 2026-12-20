import styles from './AuthorPortrait.module.css'

export const AUTHOR_PORTRAIT_SRC = '/images/sebastian-portrait.svg'

type AuthorPortraitProps = {
  testId: string
  className?: string
}

export function AuthorPortrait({ testId, className }: AuthorPortraitProps) {
  const classes = className ? `${styles.portrait} ${className}` : styles.portrait
  return (
    <img
      className={classes}
      src={AUTHOR_PORTRAIT_SRC}
      alt="Sebastian Zakrzewski"
      width={600}
      height={600}
      decoding="async"
      data-testid={testId}
    />
  )
}
