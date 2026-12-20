import styles from './Icon.module.css'

const icons = {
  menu: 'M3 5.5H21M3 12H21M3 18.5H21',
  close: 'M5 5L19 19M5 19L19 5',
  moon: 'M21 13A9 9 0 1 1 11 3A7.6 7.6 0 0 0 21 13Z',
  sun: 'M16.5 12a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  search: 'M17.5 10.25a7.25 7.25 0 1 1-14.5 0a7.25 7.25 0 1 1 14.5 0M15.5 15.5L21 21',
  external: 'M5 19L19 5M6 5H19V18',
  top: 'M12 21V3M5 10L12 3L19 10',
  rss: 'M4 4A16 16 0 0 1 20 20M4 11A9 9 0 0 1 13 20M6 19a1 1 0 1 1-2 0a1 1 0 1 1 2 0',
  down: 'M5 9L12 16L19 9',
  up: 'M5 15L12 8L19 15',
  share: 'M12 15V2.5M6.5 8L12 2.5L17.5 8M4 12V21H20V12',
  copy: 'M8 8H21V21H8ZM4.5 16H3V3H16V4.5',
} as const

export type IconName = keyof typeof icons

type IconProps = {
  name: IconName
  size?: 'default' | 'small'
}

export function Icon({ name, size = 'default' }: IconProps) {
  const dimension = size === 'small' ? 16 : 24
  return (
    <svg
      className={size === 'small' ? styles.iconSmall : styles.icon}
      width={dimension}
      height={dimension}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={icons[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
