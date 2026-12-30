'use client'

import { useEffect, useRef } from 'react'
import { prepareImages, prepareNear } from './homePreviews'
import styles from './WorkflowCards.module.css'

const centerIcon = 'gmail.svg'
const rows = [
  ['salesforce.svg', 'linkedin.svg', 'slack.svg', 'notion.svg', 'outlook-mail.svg', 'canva.svg'],
  [
    'google-drive.svg',
    'linear.svg',
    'github.svg',
    centerIcon,
    'telegram.svg',
    'hubspot-mcp.svg',
    'microsoft-teams.svg',
  ],
  ['firecrawl.svg', 'dropbox.svg', 'asana-mcp.svg', 'whatsapp.svg', 'miro-mcp.png', 'discord.svg'],
]

function hop(icon: HTMLElement) {
  icon.animate(
    [
      { transform: 'translateY(0)', easing: 'cubic-bezier(.2,.7,.35,1)' },
      { transform: 'translateY(-10%)', offset: 0.36, easing: 'ease-in' },
      { transform: 'translateY(0)', offset: 0.7, easing: 'ease-out' },
      { transform: 'translateY(-2%)', offset: 0.84, easing: 'ease-in' },
      { transform: 'translateY(0)' },
    ],
    560,
  )
}

export function ConnectorWall() {
  const wall = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = wall.current!
    const cards = el.closest('section')!
    const cancel = prepareNear(cards, 2050, () => prepareImages(cards))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const icons = Array.from(el.querySelectorAll<HTMLElement>('[data-app]'))
    let visible = false
    let timer: number | undefined
    let second: number | undefined

    function pair() {
      const first = Math.floor(Math.random() * icons.length)
      const offset = 1 + Math.floor(Math.random() * (icons.length - 1))
      hop(icons[first])
      second = window.setTimeout(() => hop(icons[(first + offset) % icons.length]), 280)
    }

    function stop() {
      window.clearInterval(timer)
      window.clearTimeout(second)
      el.getAnimations({ subtree: true }).forEach((animation) => animation.cancel())
    }

    function sync() {
      stop()
      if (visible && !document.hidden && !motion.matches) timer = window.setInterval(pair, 1100)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(el)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancel?.()
      observer.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      stop()
    }
  }, [])
  return (
    <div className={styles.wall} ref={wall} aria-hidden="true">
      {rows.map((row) => (
        <div key={row[0]}>
          {row.map((name) => (
            <span key={name} data-app={name === centerIcon ? undefined : name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={'/assets/home/connectors/' + name}
                width="42"
                height="42"
                alt=""
                loading="lazy"
              />
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
