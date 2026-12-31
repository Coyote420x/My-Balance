import { useGSAP } from '@gsap/react'
import { animate } from 'animejs'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLenis } from 'lenis/react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import Grainient from './Grainient'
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

    float w1 = sin(uv.x * 7.5 + uTime * 1.15) * cos(uv.y * 5.0 - uTime * 0.8);
    float w2 = sin((uv.x * 1.2 + uv.y) * 10.5 - uTime * 1.4) * 0.5 + 0.5;
    float radial = exp(-dot(p * 1.05, p * 1.05) * 1.3);
    float ribbon = exp(-pow((uv.y - (0.5 + sin(uv.x * 4.2 + uTime * 0.95) * 0.24)) * 2.8, 2.0));
    float ribbon2 = exp(-pow((uv.y - (0.48 + cos(uv.x * 3.4 - uTime * 0.78) * 0.22)) * 3.2, 2.0));

    vec3 deepNavy = vec3(0.051, 0.106, 0.188);
    vec3 midNavy = vec3(0.067, 0.133, 0.231);
    vec3 emerald = vec3(0.082, 0.722, 0.506);
    vec3 mint = vec3(0.431, 0.906, 0.718);

    vec3 base = mix(deepNavy, midNavy, uv.y);
    vec3 glow = mix(emerald, mint, w2 * 0.65);
    float intensity = radial * 0.24 + ribbon * 0.22 + ribbon2 * 0.16 + max(0.0, w1) * 0.1;
    vec3 color = base + glow * intensity;

    gl_FragColor = vec4(color, 1.0);
  }
`

export function ToolsAmbientShader({ paused = false }) {
  const canvasRef = useRef(null)
  const pausedRef = useRef(paused)
  const wakeRef = useRef(null)
  pausedRef.current = paused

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
      renderer.render(scene, camera)
    }
    resize()

    let visible = false
    let raf = 0
    const start = performance.now()

    const tick = (now) => {
      if (!visible || pausedRef.current || document.hidden) {
        raf = 0
        return
      }
      uniforms.uTime.value = (now - start) * 0.001
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (visible && !pausedRef.current && !document.hidden && !raf) {
        raf = requestAnimationFrame(tick)
      }
    }
    wakeRef.current = wake

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting)
        if (visible) wake()
      },
      { threshold: 0.01 }
    )
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    return () => {
      visible = false
      wakeRef.current = null
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [])

  useEffect(() => {
    if (!paused) wakeRef.current?.()
  }, [paused])

  return <canvas ref={canvasRef} className="mbl-tools-shader" aria-hidden="true" />
}

/* --------------------------------------------------------------------------
   OPCIÓN 1: TRANSICIONES 100% CONTROLADAS POR EL SCROLL (SCRUB BIDIRECCIONAL)
   position: fixed; inset: 0 → CERO altura extra, CERO franjas, avanza y
   retrocede exactamente al ritmo de tu rueda del mouse.
   -------------------------------------------------------------------------- */

const PRISM_PANEL_PALETTES = [
  ['#0b0d09', '#11223b', '#1e3a5f', '#475569'],
  ['#11223b', '#1d4d6b', '#3b82a6', '#93c5e0'],
  ['#0f172a', '#0d9488', '#2dd4bf', '#99f6e4'],
  ['#052e22', '#0d7a56', '#15b881', '#6ee7b7'],
  ['#065f46', '#15b881', '#34d399', '#a7f3d0'],
]

const PRISM_EDGE_COLORS = [
  '#070a0f',
  '#0c1a2e',
  '#0a5c55',
  '#04241b',
  '#044432',
]

export function PrismDiveTransition() {
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  lenisRef.current = lenis
  const overlayRef = useRef(null)
  const bgRef = useRef(null)
  const colsRef = useRef([])
  const edgesRef = useRef([])
  const copyRef = useRef(null)
  const [prismActive, setPrismActive] = useState(false)
  const prismActiveRef = useRef(false)

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const target = document.querySelector('#como-funciona')
    if (!target || !overlayRef.current) return undefined

    const overlay = overlayRef.current
    const bg = bgRef.current
    const cols = colsRef.current.filter(Boolean)
    const edges = edgesRef.current.filter(Boolean)
    const copy = copyRef.current

    gsap.set(overlay, { autoAlpha: 0 })
    gsap.set(bg, { opacity: 0 })
    gsap.set(cols, { yPercent: 105, rotateX: 0, opacity: 1 })
    gsap.set(edges, { opacity: 0 })
    gsap.set(copy, { opacity: 0, scale: 0.92, y: 18 })

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: target,
        start: 'bottom bottom',
        end: '+=115%',
        pin: true,
        pinSpacing: true,
        scrub: 0.25,
        onUpdate: (self) => {
          const active = self.progress > 0.005 && self.progress < 0.995
          gsap.set(overlay, { autoAlpha: active ? 1 : 0 })
          if (active !== prismActiveRef.current) {
            prismActiveRef.current = active
            setPrismActive(active)
          }
        },
        onLeave: (self) => {
          if (self.direction !== 1) return
          const toolsEl = document.querySelector('#funciones')
          if (toolsEl) {
            const activeLenis = lenisRef.current
            if (activeLenis) {
              activeLenis.scrollTo(toolsEl, { immediate: true, force: true })
            } else {
              const top = toolsEl.getBoundingClientRect().top + window.scrollY
              window.scrollTo({ top, behavior: 'instant' })
            }
            ScrollTrigger.update()
          }
        },
        onEnterBack: () => {
          gsap.set(overlay, { autoAlpha: 1 })
          if (!prismActiveRef.current) {
            prismActiveRef.current = true
            setPrismActive(true)
          }
        },
      },
    })

    // Pre-transición: los 5 paneles blancos suben uno tras otro de izquierda a derecha
    tl.to(
      cols,
      {
        yPercent: 0,
        duration: 0.26,
        stagger: 0.04,
        ease: 'power2.out',
      },
      0
    )
      .set(bg, { opacity: 1 }, 0.36)
      .to(edges, { opacity: 1, duration: 0.12, stagger: 0.025 }, 0.34)
      // Transición principal: se abren alternando arriba/abajo para revelar Herramientas
      .to(
        cols,
        {
          yPercent: (i) => (i % 2 === 0 ? -105 : 105),
          rotateX: (i) => (i % 2 === 0 ? 16 : -16),
          duration: 0.54,
          stagger: 0.04,
          ease: 'power2.inOut',
        },
        0.44
      )
      .to(copy, { opacity: 1, scale: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.56)
      .to(copy, { opacity: 0, y: -16, duration: 0.18, ease: 'power2.in' }, 0.84)

    const reverseGuard = ScrollTrigger.create({
      trigger: '#funciones',
      start: 'top 1%',
      onLeaveBack: () => {
        const endPos = tl.scrollTrigger?.end
        if (typeof endPos === 'number') {
          const activeLenis = lenisRef.current
          if (activeLenis) {
            activeLenis.scrollTo(endPos - 4, { immediate: true, force: true })
          } else {
            window.scrollTo({ top: endPos - 4, behavior: 'instant' })
          }
          gsap.set(overlay, { autoAlpha: 1 })
          ScrollTrigger.update()
        }
      },
    })

    // Pintar el pin-spacer de blanco y recalcular medidas para que no se vea la franja negra ni desfase
    if (tl.scrollTrigger?.spacer) {
      tl.scrollTrigger.spacer.style.backgroundColor = '#ffffff'
    }
    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh()
    }, 150)

    return () => {
      window.clearTimeout(refreshId)
      reverseGuard.kill()
      tl.scrollTrigger?.kill()
      tl.kill()
    }
  }, [])

  return (
    <div ref={overlayRef} className="mbl-fx" aria-hidden="true">
      <div className="mbl-fx__inner">
        <div ref={bgRef} style={{ position: 'absolute', inset: 0, opacity: 0 }}>
          <div className="mbl-prism__base" />
          <ToolsAmbientShader paused={!prismActive} />
        </div>

        <div className="mbl-prism__cols">
          {['01', '02', '03', '04', '05'].map((num, i) => (
            <div
              key={num}
              ref={(el) => {
                colsRef.current[i] = el
              }}
              className="mbl-prism__col"
            >
              <Grainient
                colors={PRISM_PANEL_PALETTES[i]}
                angle={160}
                flow={0.85}
                silk={0.4}
                grainAmount={0}
                grainAnimated={false}
                speed={0.75}
                variation={i * 2.1}
                interactive={prismActive}
                stir={1.2}
                clickSwirl={prismActive}
                intro={false}
                paused={!prismActive}
                dpr={1.25}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 0 }}
              />
              <span className="mbl-prism__col-num" style={{ position: 'relative', zIndex: 1, color: 'rgba(255,255,255,0.65)' }}>{num}</span>
              <span
                ref={(el) => {
                  edgesRef.current[i] = el
                }}
                className="mbl-prism__edge"
                style={{ zIndex: 2, background: PRISM_EDGE_COLORS[i] }}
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
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  lenisRef.current = lenis
  const overlayRef = useRef(null)
  const revealRef = useRef(null)
  const dialRef = useRef(null)
  const tickCircleRef = useRef(null)
  const labelRef = useRef(null)

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const target = document.querySelector('#funciones')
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

    gsap.set(overlay, { autoAlpha: 0 })
    gsap.set(reveal, { clipPath: 'circle(0% at 50% 50%)' })
    gsap.set(dial, { scale: 0.5, rotate: -60, opacity: 0.95 })
    gsap.set(label, { opacity: 0, scale: 0.88, y: 0 })

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: target,
        start: 'bottom bottom',
        end: '+=100%',
        pin: true,
        pinSpacing: true,
        scrub: 0.25,
        onUpdate: (self) => {
          const active = self.progress > 0.005 && self.progress < 0.999
          gsap.set(overlay, { autoAlpha: active ? 1 : 0 })
        },
        onLeave: (self) => {
          if (self.direction !== 1) return
          const planesEl = document.querySelector('#planes')
          if (planesEl) {
            const top = planesEl.getBoundingClientRect().top + window.scrollY
            const activeLenis = lenisRef.current
            if (activeLenis) {
              activeLenis.stop()
              window.scrollTo({ top, behavior: 'instant' })
              activeLenis.scrollTo(top, { immediate: true, force: true })
              window.requestAnimationFrame(() => activeLenis.start())
            } else {
              window.scrollTo({ top, behavior: 'instant' })
            }
            gsap.set(overlay, { autoAlpha: 0 })
            ScrollTrigger.update()
          }
        },
        onEnterBack: () => {
          gsap.set(overlay, { autoAlpha: 1 })
        },
      },
    })

    tl.to(reveal, { clipPath: 'circle(85% at 50% 50%)', duration: 0.8, ease: 'power2.inOut' }, 0)
      .to(dial, { scale: 1.5, rotate: 90, opacity: 1, duration: 0.82, ease: 'power2.inOut' }, 0)
      .to(label, { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' }, 0.2)
      .to(label, { opacity: 0, y: -14, duration: 0.22, ease: 'power2.in' }, 0.72)
      .to(dial, { opacity: 0, duration: 0.2 }, 0.78)

    if (tl.scrollTrigger?.spacer) {
      tl.scrollTrigger.spacer.style.backgroundColor = '#11223b'
    }

    let reversingPlanes = false
    const reverseGuard = ScrollTrigger.create({
      trigger: '#planes',
      start: 'top 1%',
      onLeaveBack: () => {
        if (reversingPlanes) return
        const st = tl.scrollTrigger
        if (!st) return
        const targetY = st.start + (st.end - st.start) * 0.96
        const activeLenis = lenisRef.current
        const jumpBack = () => {
          const stProgress = 0.96
          tl.progress(stProgress)
          gsap.set(overlay, { autoAlpha: 1 })
          if (activeLenis) {
            activeLenis.stop()
            window.scrollTo({ top: targetY, behavior: 'instant' })
            activeLenis.scrollTo(targetY, { immediate: true, force: true })
            window.requestAnimationFrame(() => {
              reversingPlanes = false
              activeLenis.start()
              ScrollTrigger.update()
            })
          } else {
            window.scrollTo({ top: targetY, behavior: 'instant' })
            reversingPlanes = false
            ScrollTrigger.update()
          }
        }

        const planesEl = document.querySelector('#planes')
        const planesReverseFn = typeof window !== 'undefined' ? window.__mblReversePlanes : null
        if (planesEl && typeof planesReverseFn === 'function') {
          reversingPlanes = true
          const planesTop = planesEl.getBoundingClientRect().top + window.scrollY
          if (activeLenis) {
            activeLenis.stop()
            window.scrollTo({ top: planesTop, behavior: 'instant' })
            activeLenis.scrollTo(planesTop, { immediate: true, force: true })
          } else {
            window.scrollTo({ top: planesTop, behavior: 'instant' })
          }
          planesReverseFn(jumpBack)
        } else {
          jumpBack()
        }
      },
    })

    return () => {
      reverseGuard.kill()
      tl.scrollTrigger?.kill()
      tl.kill()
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
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  lenisRef.current = lenis
  const overlayRef = useRef(null)
  const bgRef = useRef(null)
  const wave1Ref = useRef(null)
  const wave2Ref = useRef(null)

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const target = document.querySelector('#planes')
    if (!target || !overlayRef.current) return undefined

    const overlay = overlayRef.current
    const bg = bgRef.current
    const wave1 = wave1Ref.current
    const wave2 = wave2Ref.current

    gsap.set(overlay, { autoAlpha: 0 })
    gsap.set(bg, { opacity: 0 })
    gsap.set(wave1, { yPercent: 100 })
    gsap.set(wave2, { yPercent: 112 })

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: target,
        start: 'bottom bottom',
        end: '+=100%',
        pin: true,
        pinSpacing: true,
        scrub: 0.25,
        onUpdate: (self) => {
          const active = self.progress > 0.005 && self.progress < 0.999
          gsap.set(overlay, { autoAlpha: active ? 1 : 0 })
        },
        onLeave: (self) => {
          if (self.direction !== 1) return
          const legalEl = document.querySelector('#legal')
          if (legalEl) {
            const top = legalEl.getBoundingClientRect().top + window.scrollY
            const activeLenis = lenisRef.current
            if (activeLenis) {
              activeLenis.stop()
              window.scrollTo({ top, behavior: 'instant' })
              activeLenis.scrollTo(top, { immediate: true, force: true })
              window.requestAnimationFrame(() => activeLenis.start())
            } else {
              window.scrollTo({ top, behavior: 'instant' })
            }
            gsap.set(overlay, { autoAlpha: 0 })
            ScrollTrigger.update()
          }
        },
        onEnterBack: () => {
          gsap.set(overlay, { autoAlpha: 1 })
        },
      },
    })

    tl.to(wave1, { yPercent: -120, duration: 0.9, ease: 'power1.inOut' }, 0)
      .to(wave2, { yPercent: -120, duration: 0.9, ease: 'power1.inOut' }, 0.1)
      .set(bg, { opacity: 1 }, 0.45)

    if (tl.scrollTrigger?.spacer) {
      tl.scrollTrigger.spacer.style.backgroundColor = '#f4f8f6'
    }

    let autoReversing = false
    const reverseGuard = ScrollTrigger.create({
      trigger: '#legal',
      start: 'top 1%',
      onLeaveBack: () => {
        if (autoReversing) return
        const st = tl.scrollTrigger
        if (!st) return
        autoReversing = true
        const activeLenis = lenisRef.current
        if (activeLenis) activeLenis.stop()
        gsap.set(overlay, { autoAlpha: 1 })
        gsap.set(bg, { opacity: 1 })
        gsap.set([wave1, wave2], { yPercent: -120 })
        const revTl = gsap.timeline({
          onComplete: () => {
            const targetY = Math.max(0, st.start - 4)
            gsap.set(overlay, { autoAlpha: 0 })
            gsap.set(bg, { opacity: 0 })
            gsap.set(wave1, { yPercent: 100 })
            gsap.set(wave2, { yPercent: 112 })
            window.scrollTo({ top: targetY, behavior: 'instant' })
            if (activeLenis) {
              activeLenis.scrollTo(targetY, { immediate: true, force: true })
              window.requestAnimationFrame(() => {
                autoReversing = false
                activeLenis.start()
                ScrollTrigger.update()
              })
            } else {
              autoReversing = false
              ScrollTrigger.update()
            }
          },
        })
        revTl
          .to(wave2, { yPercent: 112, duration: 0.72, ease: 'power2.inOut' }, 0)
          .to(wave1, { yPercent: 100, duration: 0.72, ease: 'power2.inOut' }, 0.08)
          .set(bg, { opacity: 0 }, 0.38)
      },
    })

    return () => {
      reverseGuard.kill()
      tl.scrollTrigger?.kill()
      tl.kill()
    }
  }, [])

  return (
    <div ref={overlayRef} className="mbl-fx" aria-hidden="true">
      <div className="mbl-fx__inner">
        <div
          ref={bgRef}
          className="mbl-cut-liquid__bg"
        />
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
