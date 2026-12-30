import { useLayoutEffect, useRef, useState } from 'react'

// A character count can't predict line wrapping across fonts, scripts and screen sizes.
export function useClipping(text) {
  const ref = useRef(null)
  const [clipped, setClipped] = useState(false)
  useLayoutEffect(() => {
    const element = ref.current
    const measure = () => setClipped(element.scrollHeight > element.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [text])
  return [ref, clipped]
}
