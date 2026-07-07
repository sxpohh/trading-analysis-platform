import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

type RevealOptions = {
  selector?: string
  stagger?: number
  y?: number
  duration?: number
  delay?: number
}

export function useGsapReveal<T extends HTMLElement>(options: RevealOptions = {}) {
  const ref = useRef<T>(null)
  const {
    selector = '[data-reveal]',
    stagger = 0.07,
    y = 18,
    duration = 0.65,
    delay = 0.05,
  } = options

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const targets = root.querySelectorAll(selector)
    if (!targets.length) return

    if (reduced) {
      gsap.set(targets, { opacity: 1, y: 0 })
      return
    }

    gsap.set(targets, { opacity: 0, y })
    const ctx = gsap.context(() => {
      gsap.to(targets, {
        opacity: 1,
        y: 0,
        duration,
        stagger,
        delay,
        ease: 'power2.out',
      })
    }, root)

    return () => ctx.revert()
  }, [selector, stagger, y, duration, delay])

  return ref
}

export function useRouteTransition(pathname: string) {
  const mainRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = mainRef.current
    if (!el) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    gsap.fromTo(
      el,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' },
    )
  }, [pathname])

  return mainRef
}
