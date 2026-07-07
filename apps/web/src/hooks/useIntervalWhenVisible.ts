import { useEffect, useRef } from 'react'

/** Runs callback on an interval only while the document tab is visible. */
export function useIntervalWhenVisible(callback: () => void, ms: number | null) {
  const saved = useRef(callback)
  saved.current = callback

  useEffect(() => {
    if (ms == null) return

    const tick = () => {
      if (!document.hidden) saved.current()
    }

    tick()
    const id = window.setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [ms])
}
