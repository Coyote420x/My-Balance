import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import MBLogoAnimated from './MBLogoAnimated'

/**
 * Pantalla ejecutiva de despedida con GSAP al cerrar sesión
 */
export default function AppFarewellSplash({ displayName = '', onComplete }) {
  const rootRef = useRef(null)
  const centerRef = useRef(null)
  const charsRef = useRef([])
  const subRef = useRef(null)
  const lineRef = useRef(null)

  const firstName = String(displayName || '').trim().split(/\s+/)[0]
  const headline = firstName ? `Hasta pronto, ${firstName}` : 'Hasta pronto'

  useGSAP(
    () => {
      if (!rootRef.current) return
      const chars = charsRef.current.filter(Boolean)

      const tl = gsap.timeline({
        onComplete: () => {
          onComplete?.()
        },
      })

      tl.fromTo(
        rootRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: 'power2.out' }
      )
        .fromTo(
          centerRef.current,
          { scale: 0.9, y: 18, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' },
          '-=0.16'
        )
        .fromTo(
          chars,
          { opacity: 0, y: 12, filter: 'blur(6px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.36, stagger: 0.025, ease: 'power3.out' },
          '-=0.22'
        )
        .fromTo(
          lineRef.current,
          { scaleX: 0, opacity: 0, transformOrigin: 'center center' },
          { scaleX: 1, opacity: 1, duration: 0.38, ease: 'power3.inOut' },
          '-=0.2'
        )
        .fromTo(
          subRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' },
          '-=0.2'
        )
        .to(rootRef.current, { duration: 0.65 })
        .to(centerRef.current, {
          y: -18,
          scale: 0.94,
          opacity: 0,
          filter: 'blur(8px)',
          duration: 0.36,
          ease: 'power2.in',
        })
        .to(
          rootRef.current,
          { opacity: 0, duration: 0.32, ease: 'power2.inOut' },
          '-=0.22'
        )
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="app-intro-splash" aria-label="Cerrando sesión">
      <div ref={centerRef} className="app-intro-center">
        <MBLogoAnimated size={104} />
        <div className="app-intro-title" style={{ fontSize: 26 }} aria-label={headline}>
          {headline.split('').map((ch, i) => (
            <span
              key={i}
              ref={(el) => {
                charsRef.current[i] = el
              }}
              style={{ display: 'inline-block', whiteSpace: ch === ' ' ? 'pre' : 'normal' }}
            >
              {ch}
            </span>
          ))}
        </div>
        <div ref={lineRef} className="app-intro-accent-bar" />
        <div ref={subRef} className="app-intro-sub" style={{ textTransform: 'none', letterSpacing: '0.3px', fontSize: 13 }}>
          Tu balance queda seguro. Te esperamos pronto.
        </div>
      </div>
    </div>
  )
}
