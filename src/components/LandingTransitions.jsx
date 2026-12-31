import { useGSAP } from '@gsap/react'
import { animate } from 'animejs'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './LandingTransitions.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Fondo GLSL vivo en movimiento (azul marino + resplandor esmeralda orgánico)
 * usado como fondo oficial unificado de toda la sección de Herramientas (#funciones).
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
 * Helper Opción 2: posiciona al usuario en el inicio exacto de la siguiente sección
 * justo cuando la cortina está cubriendo la pantalla.
 */
function snapToSection(el) {
  if (!el) return
  const top = el.getBoundingClientRect().top + window.scrollY
  window.scrollTo({ top, behavior: 'instant' })
  ScrollTrigger.update()
}

/* --------------------------------------------------------------------------
   OPCIÓN 2: SALTO AUTOMÁTICO CON FRENO Y ENCAJE EXACTO EN LA SIGUIENTE SECCIÓN
   -------------------------------------------------------------------------- */

export function PrismDiveTransition() {
  const overlayRef = useRef(null)
  const colsRef = useRef([])
  const edgesRef = useRef([])
  const copyRef = useRef(null)
  const runningRef = useRef(false)

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const target = document.querySelector('#funciones')
    if (!target || !overlayRef.current) return undefined

    const overlay = overlayRef.current
    const cols = colsRef.current.filter(Boolean)
    const edges = edgesRef.current.filter(Boolean)
    const copy = copyRef.current

    const playCut = () => {
      if (runningRef.current) return
      runningRef.current = true
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      gsap.killTweensOf([overlay, ...cols, ...edges, copy])
      gsap.set(overlay, { autoAlpha: 1 })
      gsap.set(cols, { yPercent: 0, rotateX: 0, opacity: 1 })
      gsap.set(edges, { opacity: 0 })
      gsap.set(copy, { opacity: 0, scale: 0.92, y: 18 })

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(overlay, { autoAlpha: 0 })
          document.body.style.overflow = prevOverflow
          window.setTimeout(() => {
            runningRef.current = false
          }, 500)
        },
      })

      tl.add(() => snapToSection(target), 0.14)
        .to(edges, { opacity: 1, duration: 0.12, stagger: 0.02 }, 0)
        .to(
          cols,
          {
            yPercent: (i) => (i % 2 === 0 ? -105 : 105),
            rotateX: (i) => (i % 2 === 0 ? 16 : -16),
            opacity: 0.12,
            duration: 0.52,
            stagger: 0.035,
            ease: 'power3.inOut',
          },
          0.12
        )
        .to(copy, { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'power2.out' }, 0.24)
        .to(copy, { opacity: 0, y: -14, duration: 0.18, ease: 'power2.in' }, 0.56)
        .to(overlay, { autoAlpha: 0, duration: 0.22, ease: 'power2.out' }, 0.6)
    }

    const st = ScrollTrigger.create({
      trigger: target,
      start: 'top 95%',
      onEnter: playCut,
    })

    return () => st.kill()
  }, [])

  return (
    <div ref={overlayRef} className="mbl-fx" aria-hidden="true">
      <div className="mbl-fx__inner">
        <div className="mbl-prism__base" />
        <ToolsAmbientShader />

        <div className="mbl-prism__cols">
          {['01', '02', '03', '04', '05'].map((num, i) => (
            <div
              key={num}
              ref={(el) => {
                colsRef.current[i] = el
              }}
              className="mbl-prism__col"
            >
              <span className="mbl-prism__col-num">{num}</span>
              <span
                ref={(el) => {
                  edgesRef.current[i] = el
                }}
                className="mbl-prism__edge"
              />
            </div>
          ))}
        </div>

        <div ref={copyRef} className="mbl-prism__copy">
          <small>● 5 módulos esenciales</small>
          <strong>Herramientas que<br />trabajan contigo</strong>
        </div>
      </div>
    </div>
  )
}

export function OrbitalBlueprintTransition() {
  const overlayRef = useRef(null)
  const revealRef = useRef(null)
  const dialRef = useRef(null)
  const tickCircleRef = useRef(null)
  const labelRef = useRef(null)
  const runningRef = useRef(false)

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const target = document.querySelector('#planes')
    if (!target || !overlayRef.current) return undefined

    const overlay = overlayRef.current
    const reveal = revealRef.current
    const dial = dialRef.current
    const label = labelRef.current

    const spinAnim = animate(tickCircleRef.current, {
      strokeDashoffset: [0, -140],
      duration: 6000,
      loop: true,
      ease: 'linear',
    })

    const playCut = () => {
      if (runningRef.current) return
      runningRef.current = true
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      gsap.killTweensOf([overlay, reveal, dial, label])
      gsap.set(overlay, { autoAlpha: 1 })
      gsap.set(reveal, { clipPath: 'circle(0% at 50% 50%)' })
      gsap.set(dial, { scale: 0.3, rotate: -60, opacity: 0.95 })
      gsap.set(label, { opacity: 0, scale: 0.88, y: 0 })

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(overlay, { autoAlpha: 0 })
          document.body.style.overflow = prevOverflow
          window.setTimeout(() => {
            runningRef.current = false
          }, 500)
        },
      })

      tl.to(reveal, { clipPath: 'circle(85% at 50% 50%)', duration: 0.52, ease: 'power2.inOut' }, 0)
        .add(() => snapToSection(target), 0.34)
        .to(dial, { scale: 1.5, rotate: 90, opacity: 1, duration: 0.54, ease: 'power2.inOut' }, 0)
        .to(label, { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' }, 0.14)
        .to(label, { opacity: 0, y: -12, duration: 0.18, ease: 'power2.in' }, 0.52)
        .to(dial, { opacity: 0, duration: 0.2 }, 0.52)
        .to(overlay, { autoAlpha: 0, duration: 0.22, ease: 'power2.out' }, 0.58)
    }

    const st = ScrollTrigger.create({
      trigger: target,
      start: 'top 95%',
      onEnter: playCut,
    })

    return () => {
      st.kill()
      spinAnim?.pause?.()
    }
  }, [])

  return (
    <div ref={overlayRef} className="mbl-fx" aria-hidden="true">
      <div className="mbl-fx__inner">
        <div className="mbl-orbital__bg" />
        <div ref={revealRef} className="mbl-orbital__reveal" />

        <div ref={dialRef} className="mbl-orbital__dial">
          <svg viewBox="0 0 500 500" fill="none">
            <circle
              ref={tickCircleRef}
              cx="250"
              cy="250"
              r="224"
              stroke="#15b881"
              strokeWidth="18"
              strokeDasharray="2 12"
            />
            <circle cx="250" cy="250" r="196" stroke="#11223b" strokeWidth="1.5" strokeDasharray="6 8" opacity="0.4" />
            <circle cx="250" cy="250" r="142" stroke="#0d7a56" strokeWidth="2" opacity="0.45" />
          </svg>
        </div>

        <div ref={labelRef} className="mbl-orbital__label">
          <strong>Planes claros</strong>
          <span>Sin letras pequeñas</span>
        </div>
      </div>
    </div>
  )
}

export function LiquidRibbonTransition() {
  const overlayRef = useRef(null)
  const wave1Ref = useRef(null)
  const wave2Ref = useRef(null)
  const runningRef = useRef(false)

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const target = document.querySelector('#legal')
    if (!target || !overlayRef.current) return undefined

    const overlay = overlayRef.current
    const wave1 = wave1Ref.current
    const wave2 = wave2Ref.current

    const playCut = () => {
      if (runningRef.current) return
      runningRef.current = true
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      gsap.killTweensOf([overlay, wave1, wave2])
      gsap.set(overlay, { autoAlpha: 1 })
      gsap.set(wave1, { yPercent: 100 })
      gsap.set(wave2, { yPercent: 112 })

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(overlay, { autoAlpha: 0 })
          document.body.style.overflow = prevOverflow
          window.setTimeout(() => {
            runningRef.current = false
          }, 500)
        },
      })

      tl.to(wave1, { yPercent: -120, duration: 0.68, ease: 'power2.inOut' }, 0)
        .add(() => snapToSection(target), 0.34)
        .to(wave2, { yPercent: -120, duration: 0.68, ease: 'power2.inOut' }, 0.08)
    }

    const st = ScrollTrigger.create({
      trigger: target,
      start: 'top 95%',
      onEnter: playCut,
    })

    return () => st.kill()
  }, [])

  return (
    <div ref={overlayRef} className="mbl-fx" aria-hidden="true">
      <div className="mbl-fx__inner">
        <svg ref={wave1Ref} className="mbl-cut-liquid__wave" viewBox="0 0 1440 1200" preserveAspectRatio="none">
          <path d="M0,180 Q360,0 720,140 T1440,120 L1440,1040 Q1080,1200 720,1060 T0,1080 Z" fill="#15b881" />
        </svg>

        <svg ref={wave2Ref} className="mbl-cut-liquid__wave" viewBox="0 0 1440 1200" preserveAspectRatio="none">
          <path d="M0,160 Q360,300 720,130 T1440,170 L1440,1060 Q1080,920 720,1080 T0,1040 Z" fill="#11223b" />
        </svg>
      </div>
    </div>
  )
}
