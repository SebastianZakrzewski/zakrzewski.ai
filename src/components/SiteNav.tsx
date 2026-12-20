'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { isNavActive, NAV_ITEMS } from './nav-items'
import { Spotlight } from '../features/search/Spotlight'
import { ThemeToggle } from './ThemeToggle'
import styles from './SiteHeader.module.css'

const DESKTOP_QUERY = '(min-width: 1024px)'

type SiteNavProps = {
  searchIndexPath: string
  catalogOrder: string[]
}

export function SiteNav({ searchIndexPath, catalogOrder }: SiteNavProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const searchButtonRef = useRef<HTMLButtonElement>(null)
  const [enhanced, setEnhanced] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const desktopNavRef = useRef<HTMLElement>(null)
  const firstDesktopLinkRef = useRef<HTMLAnchorElement>(null)
  const lastFocusRef = useRef<EventTarget | null>(null)

  useEffect(() => {
    document.documentElement.classList.add('js')
    setEnhanced(true)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    function onFocusIn(event: FocusEvent) {
      lastFocusRef.current = event.target
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  }, [])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase()
      if (key !== 'k' || (!event.metaKey && !event.ctrlKey)) return
      event.preventDefault()
      setOpen(false)
      setSpotlightOpen(true)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function openSpotlight() {
    setOpen(false)
    setSpotlightOpen(true)
  }

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    function onChange() {
      const last = lastFocusRef.current
      if (media.matches) {
        const fromMenu =
          last === buttonRef.current ||
          (last instanceof Node && Boolean(panelRef.current?.contains(last)))
        setOpen(false)
        if (fromMenu) {
          queueMicrotask(() => firstDesktopLinkRef.current?.focus())
        }
        return
      }
      const fromDesktop = last instanceof Node && Boolean(desktopNavRef.current?.contains(last))
      setOpen(false)
      if (fromDesktop) {
        queueMicrotask(() => buttonRef.current?.focus())
      }
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  function closeMenu(restoreFocus: boolean) {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }

  return (
    <>
      <nav ref={desktopNavRef} className={styles.desktopNav} aria-label="Nawigacja główna">
        {NAV_ITEMS.map((item, index) => (
          <Link
            key={item.href}
            ref={index === 0 ? firstDesktopLinkRef : undefined}
            className={styles.navLink}
            href={item.href}
            aria-current={isNavActive(item.href, pathname) ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className={styles.tools}>
        <ThemeToggle />
        <button
          ref={searchButtonRef}
          className={styles.iconButton}
          type="button"
          aria-label="Otwórz wyszukiwarkę"
          aria-haspopup="dialog"
          aria-expanded={spotlightOpen}
          onClick={openSpotlight}
        >
          <Icon name="search" />
        </button>
        <button
          ref={buttonRef}
          className={`${styles.iconButton} ${styles.menuButton}`}
          type="button"
          data-menu-button=""
          aria-expanded={open}
          aria-controls="menu-glowne"
          aria-label={open ? 'Zamknij menu' : 'Otwórz menu'}
          onClick={() => (open ? closeMenu(true) : setOpen(true))}
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
      </div>
      <nav
        ref={panelRef}
        id="menu-glowne"
        className={styles.panel}
        aria-label="Menu główne"
        data-open={open ? 'true' : undefined}
        inert={enhanced && !open ? true : undefined}
      >
        <ul className={styles.panelList}>
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                className={styles.panelLink}
                href={item.href}
                aria-current={isNavActive(item.href, pathname) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Spotlight
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        searchIndexPath={searchIndexPath}
        catalogOrder={catalogOrder}
        triggerRef={searchButtonRef}
      />
    </>
  )
}
