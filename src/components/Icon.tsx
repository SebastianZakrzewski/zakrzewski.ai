import styles from './Icon.module.css'

const icons = {
  menu: 'M3 5.5H21M3 12H21M3 18.5H21',
  close: 'M5 5L19 19M5 19L19 5',
  moon: 'M21 13A9 9 0 1 1 11 3A7.6 7.6 0 0 0 21 13Z',
  sun: 'M16.5 12a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  search: 'M17.5 10.25a7.25 7.25 0 1 1-14.5 0a7.25 7.25 0 1 1 14.5 0M15.5 15.5L21 21',
} as const

export type IconName = keyof typeof icons

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className={styles.icon}
      width="24"
      height="24"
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
