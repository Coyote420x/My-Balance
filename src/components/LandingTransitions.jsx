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

/* --------------------------------------------------------------------------
   1. PRISM DIVE TRANSITION: Vista previa → Herramientas
   Ocurre EN LA MISMA SECCIÓN (margin-top: -100vh + pin: true) sin bajar por espacio vacío
   -------------------------------------------------------------------------- */
export function PrismDiveTransition() {
  const rootRef = useRef(null)
  const colsRef = useRef([])
  const edgesRef = useRef([])
  const copyRef = useRef(null)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const cols = colsRef.current.filter(Boolean)
      const edges = edgesRef.current.filter(Boolean)

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: '+=90%',
          scrub: 0.35,
          pin: true,
          onUpdate: (self) => {
            if (!rootRef.current) return
            const active = self.progress > 0.005 && self.progress < 0.995
            rootRef.current.style.opacity = active ? '1' : '0'
            rootRef.current.style.visibility = active ? 'visible' : 'hidden'
          },
        },
      })

      tl.to(edges, { opacity: 1, duration: 0.14, stagger: 0.03 }, 0)
        .to(
          cols,
          {
            yPercent: (i) => (i % 2 === 0 ? -105 : 105),
            rotateX: (i) => (i % 2 === 0 ? 18 : -18),
            opacity: 0.18,
            duration: 0.72,
            stagger: 0.05,
            ease: 'power3.inOut',
          },
          0.08
        )
        .fromTo(
          copyRef.current,
          { opacity: 0, scale: 0.9, y: 24 },
          { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: 'power2.out' },
          0.32
        )
        .to(copyRef.current, { opacity: 0, y: -24, duration: 0.24, ease: 'power2.in' }, 0.76)
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--prism" aria-hidden="true">
      <div className="mbl-cut__inner">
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

/* --------------------------------------------------------------------------
   2. ORBITAL BLUEPRINT TRANSITION: Herramientas → Planes
   Ocurre EN LA MISMA SECCIÓN (margin-top: -100vh + pin: true)
   -------------------------------------------------------------------------- */
export function OrbitalBlueprintTransition() {
  const rootRef = useRef(null)
  const revealRef = useRef(null)
  const dialRef = useRef(null)
  const tickCircleRef = useRef(null)
  const labelRef = useRef(null)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const spinAnim = animate(tickCircleRef.current, {
        strokeDashoffset: [0, -140],
        duration: 6000,
        loop: true,
        ease: 'linear',
      })

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: '+=90%',
          scrub: 0.35,
          pin: true,
          onUpdate: (self) => {
            if (!rootRef.current) return
            const active = self.progress > 0.005 && self.progress < 0.995
            rootRef.current.style.opacity = active ? '1' : '0'
            rootRef.current.style.visibility = active ? 'visible' : 'hidden'
          },
        },
      })

      tl.fromTo(
        revealRef.current,
        { clipPath: 'circle(0% at 50% 50%)' },
        { clipPath: 'circle(85% at 50% 50%)', ease: 'power2.inOut', duration: 0.92 },
        0.04
      )
        .fromTo(
          dialRef.current,
          { scale: 0.32, rotate: -60, opacity: 0.9 },
          { scale: 1.55, rotate: 90, opacity: 1, ease: 'power1.inOut', duration: 0.9 },
          0
        )
        .to(dialRef.current, { yPercent: 48, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.72)
        .fromTo(
          labelRef.current,
          { opacity: 0, scale: 0.88 },
          { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' },
          0.26
        )
        .to(labelRef.current, { opacity: 0, y: -18, duration: 0.22, ease: 'power2.in' }, 0.74)

      return () => spinAnim?.pause?.()
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--orbital" aria-hidden="true">
      <div className="mbl-cut__inner">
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

/* --------------------------------------------------------------------------
   3. LIQUID RIBBON WIPE: Planes → Confianza
   Ocurre EN LA MISMA SECCIÓN (margin-top: -100vh + pin: true)
   -------------------------------------------------------------------------- */
export function LiquidRibbonTransition() {
  const rootRef = useRef(null)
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
          end: '+=85%',
          scrub: 0.35,
          pin: true,
          onUpdate: (self) => {
            if (!rootRef.current) return
            const active = self.progress > 0.005 && self.progress < 0.995
            rootRef.current.style.opacity = active ? '1' : '0'
            rootRef.current.style.visibility = active ? 'visible' : 'hidden'
          },
        },
      })

      tl.fromTo(wave1Ref.current, { yPercent: 100 }, { yPercent: -115, duration: 0.82, ease: 'power2.inOut' }, 0.04)
        .fromTo(wave2Ref.current, { yPercent: 108 }, { yPercent: -115, duration: 0.82, ease: 'power2.inOut' }, 0.14)
        .to(baseRef.current, { yPercent: -102, duration: 0.72, ease: 'power2.inOut' }, 0.2)
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-cut mbl-cut--liquid" aria-hidden="true">
      <div className="mbl-cut__inner">
        <div ref={baseRef} className="mbl-cut-liquid__base" />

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
