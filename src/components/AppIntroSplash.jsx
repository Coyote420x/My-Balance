import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import MBLogoAnimated from './MBLogoAnimated'

/**
 * Pantalla de presentación (Splash Intro) con GSAP + efecto BlurText estilo React Bits
 * Se ejecuta cada vez que el usuario abre la aplicación.
 */
export default function AppIntroSplash({ onComplete }) {
  const rootRef = useRef(null)
  const cardRef = useRef(null)
  const charsRef = useRef([])
  const subRef = useRef(null)
  const lineRef = useRef(null)

  const titleText = 'My Balance'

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
        cardRef.current,
        { scale: 0.86, opacity: 0, y: 18 },
        { scale: 1, opacity: 1, y: 0, duration: 0.48, ease: 'power3.out' }
      )
        .fromTo(
          chars,
          {
            opacity: 0,
            y: 16,
            filter: 'blur(8px)',
          },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 0.42,
            stagger: 0.032,
            ease: 'power3.out',
          },
          '-=0.15'
        )
        .fromTo(
          lineRef.current,
          { scaleX: 0, opacity: 0, transformOrigin: 'left center' },
          { scaleX: 1, opacity: 1, duration: 0.42, ease: 'power3.inOut' },
          '-=0.22'
        )
        .fromTo(
          subRef.current,
          { opacity: 0, y: 8, filter: 'blur(4px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.36, ease: 'power2.out' },
          '-=0.26'
        )
        .to(rootRef.current, { duration: 0.38 })
        .to(rootRef.current, {
          opacity: 0,
          scale: 1.04,
          filter: 'blur(10px)',
          duration: 0.42,
          ease: 'power3.inOut',
        })
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="app-intro-splash" aria-label="Bienvenido a My Balance">
      <div ref={cardRef} className="app-intro-center">
        <MBLogoAnimated size={116} />
        <div className="app-intro-title" aria-label={titleText}>
          {titleText.split('').map((ch, i) => (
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
        <div ref={subRef} className="app-intro-sub">
          Finanzas y Negocios
        </div>
      </div>
    </div>
  )
}
