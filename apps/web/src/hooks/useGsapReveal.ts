import { useRef } from 'react'

type RevealOptions = {
  selector?: string
  stagger?: number
  y?: number
  duration?: number
  delay?: number
}

/** Spotify-style instant layout — no route/stagger animations. */
export function useGsapReveal<T extends HTMLElement>(_options: RevealOptions = {}) {
  return useRef<T>(null)
}

export function useRouteTransition(_pathname: string) {
  return useRef<HTMLElement>(null)
}
