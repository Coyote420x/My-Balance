import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import MBLogoAnimated from './MBLogoAnimated'

/**
 * Pantalla de carga elegante para procesos que toman tiempo:
 * - Verificación de código OTP de 6 dígitos
 * - Inicio de sesión / registro hacia la cuenta
 * - Actualización de credenciales
 */
export default function AppLoadingOverlay({ visible, message = 'Procesando...' }) {
  const overlayRef = useRef(null)
  const barFillRef = useRef(null)

  useGSAP(
    () => {
      if (!visible || !overlayRef.current) return
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0, backdropFilter: 'blur(0px)' },
        { opacity: 1, backdropFilter: 'blur(10px)', duration: 0.25, ease: 'power2.out' }
      )
      if (barFillRef.current) {
        gsap.fromTo(
          barFillRef.current,
          { xPercent: -100 },
          { xPercent: 100, duration: 1.1, repeat: -1, ease: 'sine.inOut' }
        )
      }
    },
    { dependencies: [visible] }
  )

  if (!visible) return null

  return (
    <div ref={overlayRef} className="app-loading-overlay" role="status" aria-live="polite">
      <div className="app-loading-card">
        <MBLogoAnimated size={84} loop />
        <div className="app-loading-title">{message}</div>
        <div className="app-loading-track">
          <div ref={barFillRef} className="app-loading-bar" />
        </div>
      </div>
    </div>
  )
}
