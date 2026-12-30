import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './LandingTransitions.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Fondo GLSL vivo en movimiento (azul marino + resplandor esmeralda orgánico)
 * usado como fondo oficial continuo de toda la sección de Herramientas (#funciones).
 */
const TOOLS_AMBIENT_FRAGMENT = `
  uniform float uTime;
  uniform vec2 uResolution;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    vec2 p = uv - 0.5;
    p.x *= uResolution.x / max(uResolution.y, 1.0);

    float w1 = sin(uv.x * 6.5 + uTime * 0.55) * cos(uv.y * 4.2 - uTime * 0.35);
    float w2 = sin((uv.x + uv.y) * 9.0 - uTime * 0.7) * 0.5 + 0.5;
    float radial = exp(-dot(p * 1.15, p * 1.15) * 1.45);
    float ribbon = exp(-pow((uv.y - (0.5 + sin(uv.x * 3.5 + uTime * 0.45) * 0.18)) * 3.2, 2.0));

    vec3 deepNavy = vec3(0.051, 0.106, 0.188);
    vec3 midNavy = vec3(0.067, 0.133, 0.231);
    vec3 emerald = vec3(0.082, 0.722, 0.506);
    vec3 mint = vec3(0.431, 0.906, 0.718);

    vec3 base = mix(deepNavy, midNavy, uv.y);
    vec3 glow = mix(emerald, mint, w2 * 0.55);
    float intensity = radial * 0.24 + ribbon * 0.14 + max(0.0, w1) * 0.05;
    vec3 color = base + glow * intensity;

    gl_FragColor = vec4(color, 1.0);
  }
`

export function ToolsAmbientShader() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
      })
    } catch {
      return undefined
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const geometry = new THREE.PlaneGeometry(2, 2)
    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    }
    const material = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: TOOLS_AMBIENT_FRAGMENT,
      uniforms,
      depthWrite: false,
    })

    scene.add(new THREE.Mesh(geometry, material))

    const resize = () => {
      const parent = canvas.parentElement
      const w = Math.max(1, parent?.clientWidth || window.innerWidth)
      const h = Math.max(1, parent?.clientHeight || window.innerHeight)
      renderer.setSize(w, h, false)
      uniforms.uResolution.value.set(w * dpr, h * dpr)
    }
    resize()

    let visible = false
    let raf = 0
    const start = performance.now()

    const tick = (now) => {
      if (!visible) {
        raf = 0
        return
      }
      uniforms.uTime.value = (now - start) * 0.001
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting)
        if (visible && !raf) raf = requestAnimationFrame(tick)
      },
      { threshold: 0.01 }
    )
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    return () => {
      visible = false
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [])

  return <canvas ref={canvasRef} className="mbl-tools-shader" aria-hidden="true" />
}

/**
 * Helper SVG: genera un rectángulo de 1000x1000 con un agujero circular exacto
 * en el centro (500, 500) usando fill-rule="evenodd".
 */
function buildHolePath(r) {
  if (r <= 0.5) return 'M0,0 H1000 V1000 H0 Z'
  const rad = Math.min(r, 850)
  return `M0,0 H1000 V1000 H0 Z M${500 + rad},500 A${rad},${rad} 0 1,0 ${500 - rad},500 A${rad},${rad} 0 1,0 ${500 + rad},500 Z`
}

/* --------------------------------------------------------------------------
   1. APERTURE TRANSITION: Tu día a día (#e6fff5) → Vista previa (#ffffff REAL)
   Invisible antes de activarse · Abre agujero real mostrando Vista previa debajo
   -------------------------------------------------------------------------- */
export function ApertureTransition() {
  const rootRef = useRef(null)
  const stickyRef = useRef(null)
  const maskPathRef = useRef(null)
  const ringOuterRef = useRef(null)
  const ringInnerRef = useRef(null)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const state = { r: 0 }

      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.25,
        onUpdate: (self) => {
          const p = self.progress
          // 0..0.06: completamente liso sin mostrar círculo sospechoso
          if (p <= 0.04) {
            state.r = 0
            maskPathRef.current?.setAttribute('d', buildHolePath(0))
            if (ringOuterRef.current) {
              ringOuterRef.current.style.opacity = '0'
              ringOuterRef.current.style.transform = 'scale(0.1) rotate(0deg)'
            }
            if (ringInnerRef.current) {
              ringInnerRef.current.style.opacity = '0'
              ringInnerRef.current.style.transform = 'scale(0.1) rotate(0deg)'
            }
            if (stickyRef.current) {
              stickyRef.current.style.opacity = '1'
              stickyRef.current.style.visibility = 'visible'
            }
            return
          }

          if (p >= 0.98) {
            if (stickyRef.current) {
              stickyRef.current.style.opacity = '0'
              stickyRef.current.style.visibility = 'hidden'
            }
            return
          }

          const t = (p - 0.04) / 0.94
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
          const radius = eased * 820

          maskPathRef.current?.setAttribute('d', buildHolePath(radius))

          const ringFade = t < 0.12 ? t / 0.12 : t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1
          const ringScale = Math.max(0.08, radius / 220)

          if (ringOuterRef.current) {
            ringOuterRef.current.style.opacity = String(ringFade)
            ringOuterRef.current.style.transform = `scale(${ringScale.toFixed(3)}) rotate(${(t * 110).toFixed(1)}deg)`
          }
          if (ringInnerRef.current) {
            ringInnerRef.current.style.opacity = String(ringFade * 0.85)
            ringInnerRef.current.style.transform = `scale(${(ringScale * 0.88).toFixed(3)}) rotate(${(-t * 140).toFixed(1)}deg)`
          }
          if (stickyRef.current) {
            stickyRef.current.style.opacity = '1'
            stickyRef.current.style.visibility = 'visible'
          }
        },
      })
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--aperture" aria-hidden="true">
      <div ref={stickyRef} className="mbl-cut__sticky">
        <svg className="mbl-cut__svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
          <path ref={maskPathRef} d="M0,0 H1000 V1000 H0 Z" fill="#e6fff5" fillRule="evenodd" />
          <g
            ref={ringOuterRef}
            style={{ transformOrigin: '500px 500px', opacity: 0 }}
          >
            <circle cx="500" cy="500" r="228" fill="none" stroke="#15b881" strokeWidth="5" strokeDasharray="82 48" />
            <circle cx="500" cy="500" r="244" fill="none" stroke="#11223b" strokeWidth="2" strokeDasharray="3 14" opacity="0.55" />
          </g>
          <g
            ref={ringInnerRef}
            style={{ transformOrigin: '500px 500px', opacity: 0 }}
          >
            <circle cx="500" cy="500" r="212" fill="none" stroke="#0d7a56" strokeWidth="2" strokeDasharray="2 10" />
          </g>
        </svg>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   2. PRISM DIVE TRANSITION: Vista previa (#ffffff) → Herramientas (#funciones REAL)
   Blanco puro sin costuras antes de abrir · 5 persianas se abren directo sobre Herramientas
   -------------------------------------------------------------------------- */
export function PrismDiveTransition() {
  const rootRef = useRef(null)
  const stickyRef = useRef(null)
  const colsRef = useRef([])
  const edgesRef = useRef([])

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const cols = colsRef.current.filter(Boolean)
      const edges = edgesRef.current.filter(Boolean)

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.3,
          onUpdate: (self) => {
            if (!stickyRef.current) return
            stickyRef.current.style.visibility = self.progress >= 0.99 ? 'hidden' : 'visible'
          },
        },
      })

      tl.to(edges, { opacity: 1, duration: 0.14, stagger: 0.03 }, 0.04)
        .to(
          cols,
          {
            yPercent: (i) => (i % 2 === 0 ? -106 : 106),
            duration: 0.84,
            stagger: 0.045,
            ease: 'power3.inOut',
          },
          0.1
        )
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--prism" aria-hidden="true">
      <div ref={stickyRef} className="mbl-cut__sticky">
        <div className="mbl-cut-prism__cols">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              ref={(el) => {
                colsRef.current[i] = el
              }}
              className="mbl-cut-prism__col"
            >
              <span
                ref={(el) => {
                  edgesRef.current[i] = el
                }}
                className="mbl-cut-prism__edge"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   3. ORBITAL BLUEPRINT TRANSITION: Herramientas (#11223b) → Planes (#planes REAL)
   Agujero y anillo de rayitas 100% concéntricos en el mismo SVG · Cero hueco arriba
   -------------------------------------------------------------------------- */
export function OrbitalBlueprintTransition() {
  const rootRef = useRef(null)
  const stickyRef = useRef(null)
  const maskPathRef = useRef(null)
  const dialGroupRef = useRef(null)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.25,
        onUpdate: (self) => {
          const p = self.progress
          if (p <= 0.04) {
            maskPathRef.current?.setAttribute('d', buildHolePath(0))
            if (dialGroupRef.current) {
              dialGroupRef.current.style.opacity = '0'
              dialGroupRef.current.style.transform = 'scale(0.1) rotate(0deg)'
            }
            if (stickyRef.current) {
              stickyRef.current.style.opacity = '1'
              stickyRef.current.style.visibility = 'visible'
            }
            return
          }

          if (p >= 0.98) {
            if (stickyRef.current) {
              stickyRef.current.style.opacity = '0'
              stickyRef.current.style.visibility = 'hidden'
            }
            return
          }

          const t = (p - 0.04) / 0.94
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
          const radius = eased * 820

          maskPathRef.current?.setAttribute('d', buildHolePath(radius))

          const dialFade = t < 0.1 ? t / 0.1 : t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1
          const dialScale = Math.max(0.08, radius / 215)

          if (dialGroupRef.current) {
            dialGroupRef.current.style.opacity = String(dialFade)
            dialGroupRef.current.style.transform = `scale(${dialScale.toFixed(3)}) rotate(${(t * 135).toFixed(1)}deg)`
          }
          if (stickyRef.current) {
            stickyRef.current.style.opacity = '1'
            stickyRef.current.style.visibility = 'visible'
          }
        },
      })
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--orbital" aria-hidden="true">
      <div ref={stickyRef} className="mbl-cut__sticky">
        <svg className="mbl-cut__svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
          <path ref={maskPathRef} d="M0,0 H1000 V1000 H0 Z" fill="#11223b" fillRule="evenodd" />
          <g ref={dialGroupRef} style={{ transformOrigin: '500px 500px', opacity: 0 }}>
            <circle cx="500" cy="500" r="228" fill="none" stroke="#15b881" strokeWidth="20" strokeDasharray="3 13" />
            <circle cx="500" cy="500" r="204" fill="none" stroke="#6ee7b7" strokeWidth="2" opacity="0.7" />
          </g>
        </svg>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   4. LIQUID RIBBON WIPE: Planes (#f7fcf9) → Confianza (#legal REAL)
   Triple onda líquida elástica estilo corte de video profesional
   -------------------------------------------------------------------------- */
export function LiquidRibbonTransition() {
  const rootRef = useRef(null)
  const stickyRef = useRef(null)
  const baseRef = useRef(null)
  const wave1Ref = useRef(null)
  const wave2Ref = useRef(null)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.3,
          onUpdate: (self) => {
            if (!stickyRef.current) return
            stickyRef.current.style.visibility = self.progress >= 0.99 ? 'hidden' : 'visible'
          },
        },
      })

      // Las 3 ondas barren hacia arriba de golpe y despejan #legal directamente debajo
      tl.fromTo(wave1Ref.current, { yPercent: 100 }, { yPercent: -115, duration: 0.82, ease: 'power2.inOut' }, 0.04)
        .fromTo(wave2Ref.current, { yPercent: 108 }, { yPercent: -115, duration: 0.82, ease: 'power2.inOut' }, 0.14)
        .to(baseRef.current, { yPercent: -102, duration: 0.72, ease: 'power2.inOut' }, 0.2)
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--liquid" aria-hidden="true">
      <div ref={stickyRef} className="mbl-cut__sticky">
        <div ref={baseRef} className="mbl-cut-liquid__base" />

        {/* Onda 1: Esmeralda vibrante */}
        <svg
          ref={wave1Ref}
          className="mbl-cut-liquid__wave"
          viewBox="0 0 1440 1200"
          preserveAspectRatio="none"
        >
          <path
            d="M0,180 Q360,0 720,140 T1440,120 L1440,1040 Q1080,1200 720,1060 T0,1080 Z"
            fill="#15b881"
          />
        </svg>

        {/* Onda 2: Azul Marino profundo */}
        <svg
          ref={wave2Ref}
          className="mbl-cut-liquid__wave"
          viewBox="0 0 1440 1200"
          preserveAspectRatio="none"
        >
          <path
            d="M0,160 Q360,300 720,130 T1440,170 L1440,1060 Q1080,920 720,1080 T0,1040 Z"
            fill="#11223b"
          />
        </svg>
      </div>
    </div>
  )
}
