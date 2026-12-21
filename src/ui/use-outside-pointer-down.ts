import { useEffect, type RefObject } from 'react'

// While `active`, calls `onOutside` when the pointer goes down outside `ref`
// (closing a menu when the user clicks elsewhere).
export function useOutsidePointerDown(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onOutside: () => void,
) {
  useEffect(() => {
    if (!active) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOutside()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [active, onOutside, ref])
}
