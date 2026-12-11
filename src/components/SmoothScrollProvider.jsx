import gsap from 'gsap'
import { ReactLenis } from 'lenis/react'
import 'lenis/dist/lenis.css'
import { useEffect, useRef } from 'react'

/**
 * Proveedor de Scroll Suave (Lenis) sincronizado con el ticker de GSAP
 */
export default function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null)

  useEffect(() => {
    const update = (time) => {
      lenisRef.current?.lenis?.raf(time * 1000)
    }
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(update)
    }
  }, [])

  return (
    <ReactLenis
      ref={lenisRef}
      root
      options={{
        autoRaf: false,
        duration: 1.35,
        lerp: 0.08,
        wheelMultiplier: 0.95,
        smoothWheel: true,
        syncTouch: false,
        prevent: (node) =>
          Boolean(
            node?.closest?.('.modal-backdrop, .exec-fs-overlay, .tx-history-scroll, .tour-scrollable-modal')
          ),
      }}
    >
      {children}
    </ReactLenis>
  )
}
