import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useId, useRef } from 'react'

/**
 * Recreación vectorial SVG de alta precisión del logo de My Balance (MB):
 * - Izquierda ("M" en azul marino profundo #111a2e con corte diagonal)
 * - Derecha ("B" en verde esmeralda #10b981 con flecha interna de crecimiento ascendente)
 */
export default function MBLogoAnimated({
  size = 112,
  loop = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '')
  const svgRef = useRef(null)
  const mMainRef = useRef(null)
  const mStemRef = useRef(null)
  const bPathRef = useRef(null)
  const glowRef = useRef(null)

  useGSAP(
    () => {
      if (!svgRef.current) return
      const mMain = mMainRef.current
      const mStem = mStemRef.current
      const bPath = bPathRef.current
      const glow = glowRef.current

      if (loop) {
        gsap.fromTo(
          svgRef.current,
          { scale: 0.94, rotate: -1.5 },
          {
            scale: 1.04,
            rotate: 1.5,
            duration: 1.15,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          }
        )
        if (bPath) {
          gsap.fromTo(
            bPath,
            { filter: 'drop-shadow(0px 0px 2px rgba(16, 185, 129, 0.25))' },
            {
              filter: 'drop-shadow(0px 0px 14px rgba(16, 185, 129, 0.75))',
              duration: 0.95,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            }
          )
        }
        return
      }

      const tl = gsap.timeline()
      tl.fromTo(
        mMain,
        { y: 26, opacity: 0, scale: 0.88, transformOrigin: 'center bottom' },
        { y: 0, opacity: 1, scale: 1, duration: 0.52, ease: 'power4.out' }
      )
        .fromTo(
          mStem,
          { y: 20, opacity: 0, scaleY: 0.3, transformOrigin: 'center bottom' },
          { y: 0, opacity: 1, scaleY: 1, duration: 0.4, ease: 'back.out(1.8)' },
          '-=0.34'
        )
        .fromTo(
          bPath,
          {
            x: -14,
            y: 14,
            opacity: 0,
            scale: 0.84,
            transformOrigin: 'left bottom',
          },
          {
            x: 0,
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.58,
            ease: 'back.out(1.6)',
          },
          '-=0.26'
        )

      if (glow) {
        tl.fromTo(
          glow,
          { opacity: 0, scale: 0.65, transformOrigin: 'center center' },
          { opacity: 0.85, scale: 1.12, duration: 0.42, yoyo: true, repeat: 1, ease: 'sine.inOut' },
          '-=0.35'
        )
      }
    },
    { scope: svgRef, dependencies: [loop] }
  )

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="My Balance Logo"
    >
      <defs>
        <linearGradient id={`mbNavy_${uid}`} x1="28" y1="60" x2="115" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#17233f" />
          <stop offset="100%" stopColor="#0d1526" />
        </linearGradient>
        <linearGradient id={`mbEmerald_${uid}`} x1="122" y1="60" x2="206" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#19c990" />
          <stop offset="100%" stopColor="#0ea572" />
        </linearGradient>
        <radialGradient id={`mbGlow_${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Halo esmeralda sutil detrás */}
      <circle ref={glowRef} cx="132" cy="122" r="88" fill={`url(#mbGlow_${uid})`} opacity="0.35" />

      {/* Placa blanca redondeada fiel al ícono de la marca */}
      <rect
        x="14"
        y="14"
        width="212"
        height="212"
        rx="48"
        fill="#ffffff"
        stroke="rgba(17, 24, 39, 0.08)"
        strokeWidth="2"
      />

      {/* Lado Izquierdo: "M" con corte diagonal */}
      <path
        ref={mMainRef}
        d="M 38 174 L 38 72 L 77 110 L 116 68 L 116 95 L 77 136 L 56 115 L 56 174 Z"
        fill={`url(#mbNavy_${uid})`}
      />
      {/* Pilar inferior derecho de la M debajo del corte diagonal */}
      <path
        ref={mStemRef}
        d="M 98 124 L 116 106 L 116 174 L 98 174 Z"
        fill={`url(#mbNavy_${uid})`}
      />

      {/* Lado Derecho: "B" verde esmeralda con flecha interna de crecimiento */}
      <path
        ref={bPathRef}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 124 68 H 166 C 185 68 197 79 197 95 C 197 107 190 115 180 119 C 193 123 202 134 202 148 C 202 165 188 174 167 174 H 124 V 121 L 143 102 L 159 118 L 175 104 C 178 101 179 98 179 95 C 179 89 174 86 165 86 H 124 V 68 Z M 142 128 V 156 H 166 C 177 156 183 151 183 143 C 183 135 177 130 167 130 L 159 138 L 142 128 Z"
        fill={`url(#mbEmerald_${uid})`}
      />
    </svg>
  )
}
