import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'

/**
 * Destello luminoso en los 4 bordes de la pantalla del celular/PC:
 * - type: 'red' (alerta de stock bajo / error de clave)
 * - type: 'green' (pedido completado / entregado / pago cobrado)
 */
export default function ScreenEdgeFlash({ flashEvent }) {
  const frameRef = useRef(null)

  useGSAP(
    () => {
      if (!flashEvent || !frameRef.current) return
      const isRed = flashEvent.color === 'red'
      const glowColor = isRed ? '239, 68, 68' : '16, 185, 129'
      const el = frameRef.current

      gsap.killTweensOf(el)
      gsap.set(el, {
        boxShadow: `inset 0 0 28px 6px rgba(${glowColor}, 0.88), inset 0 0 65px 12px rgba(${glowColor}, 0.42)`,
        borderColor: `rgba(${glowColor}, 0.95)`,
        opacity: 0,
      })

      const tl = gsap.timeline()
      tl.to(el, { opacity: 1, duration: 0.14, ease: 'power3.out' })
        .to(el, { opacity: 0.25, duration: 0.14, ease: 'sine.inOut' })
        .to(el, { opacity: 0.95, duration: 0.14, ease: 'power2.out' })
        .to(el, { opacity: 0, duration: 0.45, ease: 'power2.out' })
    },
    { dependencies: [flashEvent?.id] }
  )

  return <div ref={frameRef} className="screen-edge-flash" aria-hidden="true" />
}
