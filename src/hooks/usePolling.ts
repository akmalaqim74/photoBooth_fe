import { useEffect, useRef } from 'react'

/** Calls `fn` immediately, then every `intervalMs` while `enabled` is true. */
export function usePolling(fn: () => void, intervalMs: number, enabled: boolean): void {
  const savedFn = useRef(fn)
  savedFn.current = fn

  useEffect(() => {
    if (!enabled) return

    savedFn.current()
    const id = setInterval(() => savedFn.current(), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs, enabled])
}
