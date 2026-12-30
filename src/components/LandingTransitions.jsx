import { useGSAP } from '@gsap/react'
import { animate } from 'animejs'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './LandingTransitions.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Canvas GLSL ligero de Three.js que se pausa fuera de pantalla (IntersectionObserver)
 * y libera completamente memoria/WebGL al desmontarse.
 */
function AmbientShaderCanvas({ fragmentShader, progressRef }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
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
      uProgress: { value: 0 },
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
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
    })

    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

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

    const renderLoop = (now) => {
      if (!visible) {
        raf = 0
        return
      }
      uniforms.uTime.value = (now - start) * 0.001
      uniforms.uProgress.value = progressRef?.current ?? 0
      renderer.render(scene, camera)
      raf = requestAnimationFrame(renderLoop)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isVis = entries.some((e) => e.isIntersecting)
        visible = isVis
        if (visible && !raf) {
          raf = requestAnimationFrame(renderLoop)
        }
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
  }, [fragmentShader, progressRef])

  return <canvas ref={canvasRef} className="mbl-trans__webgl" aria-hidden="true" />
}

const PRISM_FRAGMENT = `
  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uResolution;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float wave = sin(uv.x * 16.0 + uTime * 1.4) * 0.5 + 0.5;
    float sweep = smoothstep(0.0, 0.9, uProgress);
    float band = exp(-pow((uv.y - (1.0 - sweep * 1.15)) * 5.2, 2.0));
    vec3 emerald = vec3(0.082, 0.722, 0.506);
    vec3 mint = vec3(0.431, 0.906, 0.718);
    vec3 color = mix(emerald, mint, wave * 0.6);
    float alpha = (band * 0.42 + wave * 0.06 * sweep) * sin(uProgress * 3.14159);
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.55));
  }
`

const VAULT_FRAGMENT = `
  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uResolution;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p);
    float ripple = sin(r * 22.0 - uTime * 1.8 - uProgress * 6.0) * 0.5 + 0.5;
    float ring = exp(-pow((r - uProgress * 0.62) * 8.0, 2.0));
    vec3 emerald = vec3(0.082, 0.722, 0.506);
    vec3 mint = vec3(0.655, 0.953, 0.816);
    vec3 col = mix(emerald, mint, ripple);
    float alpha = ring * 0.34 * (1.0 - abs(uProgress - 0.5) * 1.6);
    gl_FragColor = vec4(col, max(0.0, alpha));
  }
`

/* --------------------------------------------------------------------------
   1. APERTURE TRANSITION: Tu día a día (#e6fff5) → Vista previa (#ffffff)
   -------------------------------------------------------------------------- */
export function ApertureTransition() {
  const rootRef = useRef(null)
  const pinRef = useRef(null)
  const revealRef = useRef(null)
  const outerRingRef = useRef(null)
  const innerRingRef = useRef(null)
  const centerRef = useRef(null)
  const cornersRef = useRef([])

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      // Anime.js: sutil respiración del anillo exterior
      const pulseAnim = animate(outerRingRef.current, {
        opacity: [0.65, 1],
        duration: 1800,
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          pin: pinRef.current,
        },
      })

      tl.fromTo(
        revealRef.current,
        { clipPath: 'circle(0% at 50% 50%)' },
        { clipPath: 'circle(78% at 50% 50%)', ease: 'power2.inOut', duration: 1 },
        0
      )
        .fromTo(outerRingRef.current, { rotate: -35, scale: 0.55 }, { rotate: 95, scale: 1.45, ease: 'none', duration: 1 }, 0)
        .fromTo(innerRingRef.current, { rotate: 45, scale: 0.45 }, { rotate: -115, scale: 1.65, ease: 'none', duration: 1 }, 0)
        .fromTo(centerRef.current, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }, 0.08)
        .to(centerRef.current, { opacity: 0, scale: 1.12, duration: 0.28, ease: 'power2.in' }, 0.72)

      cornersRef.current.filter(Boolean).forEach((el, idx) => {
        const sx = idx % 2 === 0 ? -42 : 42
        const sy = idx < 2 ? -32 : 32
        tl.fromTo(el, { x: 0, y: 0, opacity: 0.85 }, { x: sx, y: sy, opacity: 0, ease: 'power1.in', duration: 0.9 }, 0.1)
      })

      return () => pulseAnim?.pause?.()
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-trans mbl-trans--aperture" aria-hidden="true">
      <div ref={pinRef} className="mbl-trans__pin">
        <div ref={revealRef} className="mbl-aperture__reveal">
          <div className="mbl-aperture__grid" />
        </div>

        <div className="mbl-aperture__corners">
          {['tl', 'tr', 'bl', 'br'].map((pos, i) => (
            <span
              key={pos}
              ref={(el) => {
                cornersRef.current[i] = el
              }}
              className={`mbl-aperture__corner mbl-aperture__corner--${pos}`}
            />
          ))}
        </div>

        <div className="mbl-aperture__optics">
          <svg ref={outerRingRef} className="mbl-aperture__ring-svg" viewBox="0 0 400 400" fill="none">
            <circle cx="200" cy="200" r="184" stroke="#11223b" strokeWidth="1.5" strokeDasharray="3 11" opacity="0.55" />
            <circle cx="200" cy="200" r="168" stroke="#15b881" strokeWidth="3" strokeDasharray="68 42" opacity="0.85" />
          </svg>
          <svg ref={innerRingRef} className="mbl-aperture__ring-svg" viewBox="0 0 400 400" fill="none">
            <circle cx="200" cy="200" r="128" stroke="#0d7a56" strokeWidth="1.5" strokeDasharray="2 7" opacity="0.7" />
            <path d="M200 54 V74 M200 326 V346 M54 200 H74 M326 200 H346" stroke="#11223b" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div ref={centerRef} className="mbl-aperture__center">
            <strong>Tu negocio<br />por dentro</strong>
            <span>Vista interactiva</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   2. PRISM DIVE TRANSITION: Vista previa (#ffffff) → Herramientas (#11223b)
   -------------------------------------------------------------------------- */
export function PrismDiveTransition() {
  const rootRef = useRef(null)
  const pinRef = useRef(null)
  const colsRef = useRef([])
  const edgesRef = useRef([])
  const copyRef = useRef(null)
  const progressRef = useRef(0)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          pin: pinRef.current,
          onUpdate: (self) => {
            progressRef.current = self.progress
          },
        },
      })

      const cols = colsRef.current.filter(Boolean)
      const edges = edgesRef.current.filter(Boolean)

      tl.to(edges, { opacity: 1, duration: 0.16, stagger: 0.04 }, 0)
        .to(
          cols,
          {
            yPercent: (i) => (i % 2 === 0 ? -105 : 105),
            rotateX: (i) => (i % 2 === 0 ? 18 : -18),
            opacity: 0.18,
            duration: 0.78,
            stagger: 0.055,
            ease: 'power3.inOut',
          },
          0.08
        )
        .fromTo(
          copyRef.current,
          { opacity: 0, scale: 0.9, y: 24 },
          { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'power2.out' },
          0.32
        )
        .to(copyRef.current, { opacity: 0, y: -24, duration: 0.25, ease: 'power2.in' }, 0.76)
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-trans mbl-trans--prism" aria-hidden="true">
      <div ref={pinRef} className="mbl-trans__pin">
        <div className="mbl-prism__base" />
        <AmbientShaderCanvas fragmentShader={PRISM_FRAGMENT} progressRef={progressRef} />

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
   3. ORBITAL BLUEPRINT TRANSITION: Herramientas (#11223b) → Planes (#f7fcf9)
   -------------------------------------------------------------------------- */
export function OrbitalBlueprintTransition() {
  const rootRef = useRef(null)
  const pinRef = useRef(null)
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
          end: 'bottom bottom',
          scrub: 0.45,
          pin: pinRef.current,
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
          { scale: 0.35, rotate: -60, opacity: 0.9 },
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
    <div ref={rootRef} className="mbl-trans mbl-trans--orbital" aria-hidden="true">
      <div ref={pinRef} className="mbl-trans__pin">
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
   4. VAULT SEAL TRANSITION: Planes (#f7fcf9) → Confianza (#effcf6)
   -------------------------------------------------------------------------- */
export function VaultSealTransition() {
  const rootRef = useRef(null)
  const pinRef = useRef(null)
  const leftDoorRef = useRef(null)
  const rightDoorRef = useRef(null)
  const seamRef = useRef(null)
  const sealRef = useRef(null)
  const captionRef = useRef(null)
  const progressRef = useRef(0)

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          pin: pinRef.current,
          onUpdate: (self) => {
            progressRef.current = self.progress
          },
        },
      })

      tl.fromTo(sealRef.current, { rotate: 0, scale: 0.92 }, { rotate: 45, scale: 1.08, duration: 0.36, ease: 'power2.inOut' }, 0)
        .to(seamRef.current, { opacity: 0, duration: 0.22 }, 0.34)
        .to(leftDoorRef.current, { xPercent: -102, ease: 'power3.inOut', duration: 0.65 }, 0.28)
        .to(rightDoorRef.current, { xPercent: 102, ease: 'power3.inOut', duration: 0.65 }, 0.28)
        .to(sealRef.current, { scale: 0.4, opacity: 0, duration: 0.32, ease: 'power2.in' }, 0.55)
        .fromTo(captionRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.25 }, 0.08)
        .to(captionRef.current, { opacity: 0, y: -12, duration: 0.22 }, 0.68)
    },
    { scope: rootRef }
  )

  return (
    <div ref={rootRef} className="mbl-trans mbl-trans--vault" aria-hidden="true">
      <div ref={pinRef} className="mbl-trans__pin">
        <div className="mbl-vault__reveal" />
        <AmbientShaderCanvas fragmentShader={VAULT_FRAGMENT} progressRef={progressRef} />

        <div ref={leftDoorRef} className="mbl-vault__door mbl-vault__door--left" />
        <div ref={rightDoorRef} className="mbl-vault__door mbl-vault__door--right" />
        <div ref={seamRef} className="mbl-vault__seam" />

        <div ref={sealRef} className="mbl-vault__seal">
          <svg viewBox="0 0 64 64" fill="none">
            <rect x="14" y="14" width="36" height="36" rx="10" stroke="#11223b" strokeWidth="3.5" />
            <path d="M22 32 L29 39 L42 25" stroke="#15b881" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div ref={captionRef} className="mbl-vault__caption">
          <span>Respaldo, privacidad y control total</span>
        </div>
      </div>
    </div>
  )
}
