import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'

/**
 * Destello luminoso suave estilo Ambilight / Apple Intelligence en los bordes de la pantalla:
 * - color: 'red' (alerta de stock bajo / error de clave)
 * - color: 'green' (pedido completado / entregado / pago cobrado)
 */
export default function ScreenEdgeFlash({ flashEvent }) {
  const frameRef = useRef(null)

  useGSAP(
    () => {
      if (!flashEvent || !frameRef.current) return
      const isRed = flashEvent.color === 'red'
      const rgb = isRed ? '239, 68, 68' : '16, 185, 129'
      const el = frameRef.current

      gsap.killTweensOf(el)
      gsap.set(el, {
        background: `
          radial-gradient(ellipse 85% 22% at 50% 0%, rgba(${rgb}, 0.38), transparent 72%),
          radial-gradient(ellipse 85% 22% at 50% 100%, rgba(${rgb}, 0.34), transparent 72%),
          radial-gradient(ellipse 22% 85% at 0% 50%, rgba(${rgb}, 0.30), transparent 72%),
          radial-gradient(ellipse 22% 85% at 100% 50%, rgba(${rgb}, 0.30), transparent 72%)
        `,
        boxShadow: `inset 0 0 44px 6px rgba(${rgb}, 0.52), inset 0 0 110px 18px rgba(${rgb}, 0.20)`,
        opacity: 0,
      })

      const tl = gsap.timeline()
      tl.to(el, { opacity: 1, duration: 0.24, ease: 'power2.out' })
        .to(el, { opacity: 0.45, duration: 0.22, ease: 'sine.inOut' })
        .to(el, { opacity: 0.92, duration: 0.22, ease: 'sine.out' })
        .to(el, { opacity: 0, duration: 0.65, ease: 'power3.out' })
    },
    { dependencies: [flashEvent?.id] }
  )

  return <div ref={frameRef} className="screen-edge-flash" aria-hidden="true" />
}
