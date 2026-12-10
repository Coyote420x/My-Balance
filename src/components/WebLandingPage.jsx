import { useGSAP } from '@gsap/react'
import { animate, stagger } from 'animejs'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatCOP } from '../lib/storage'
import CircularGallery from './CircularGallery'
import PixelCard from './PixelCard'
import './WebLandingPage.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const MARQUEE_ITEMS = [
  'PWA instalable en Android, iOS y PC',
  '100% Offline + sincronización en nube',
  '5 KPIs en vivo y 3 Cajas automáticas',
  'Cronograma Lista & Gantt con festivos',
  'Catálogo Digital 3D + QR único + PDF',
  'Comprobantes HD y exportación CSV',
  'Bloqueo con PIN o huella',
]

const STRIKES = [
  { num: '01', variant: 'emerald', text: 'Mezclas tu ganancia con la plata de los insumos y al final no sabes cuánto ganaste.' },
  { num: '02', variant: 'white', text: 'Prometes fechas de entrega a ojo y terminas trasnochando para cumplir.' },
  { num: '03', variant: 'dark', text: 'Te quedas sin materiales a mitad de un pedido porque nadie te avisó a tiempo.' },
  { num: '04', variant: 'white', text: 'Pierdes la cuenta de quién te abonó, quién te debe y cuánto falta por cobrar.' },
  { num: '05', variant: 'emerald', text: 'Mandar fotos sueltas por chat te hace ver informal frente a clientes nuevos.' },
]

const TRADES_STICKERS = [
  { label: 'Bisutería', tilt: '-4deg' },
  { label: 'Repostería', tilt: '3deg' },
  { label: 'Crochet y Tejidos', tilt: '-2deg' },
  { label: 'Ropa y Moda', tilt: '4deg' },
  { label: 'Velas Artesanales', tilt: '-3deg' },
  { label: 'Papelería Creativa', tilt: '2deg' },
  { label: 'Accesorios', tilt: '-5deg' },
  { label: 'Cosméticos', tilt: '3deg' },
  { label: 'Calzado', tilt: '-2deg' },
  { label: 'Regalos y Detalles', tilt: '4deg' },
  { label: 'Manualidades', tilt: '-3deg' },
  { label: 'Estampados', tilt: '2deg' },
  { label: 'Comida Casera', tilt: '-4deg' },
  { label: 'Tiendas de Reventa', tilt: '3deg' },
]

const SIM_PRODUCTS = [
  { id: 'bolso', name: 'Bolso tejido', price: 120000, inv: 42000, labor: 28000, profit: 50000 },
  { id: 'torta', name: 'Torta personalizada', price: 95000, inv: 34000, labor: 21000, profit: 40000 },
  { id: 'tenis', name: 'Tenis (Compro y vendo)', price: 180000, inv: 110000, labor: 10000, profit: 60000 },
]

const CATALOG_DEMO_ITEMS = [
  { id: 'd1', name: 'Bolso Circular Artesanal', price: 120000, discount: 105000, tag: 'Más vendido', color: '#0eb57d' },
  { id: 'd2', name: 'Strap 6 Pétalos Premium', price: 45000, discount: 0, tag: 'Hecho a mano', color: '#6366f1' },
  { id: 'd3', name: 'Rosario en Murano #8', price: 28000, discount: 24000, tag: 'Oferta', color: '#ec4899' },
  { id: 'd4', name: 'Bolso de Mano Ejecutivo', price: 140000, discount: 0, tag: 'Nuevo', color: '#f59e0b' },
]

const COMPARE_ROWS = [
  { feature: 'Modos Creo desde 0 y Compro y vendo', basic: '✅', pro: '✅' },
  { feature: '5 KPIs, 3 Cajas, Abonos y Comprobantes HD', basic: '✅', pro: '✅' },
  { feature: 'Vista Lista del cronograma + Cotización rápida', basic: '✅', pro: '✅' },
  { feature: 'Vista Gantt + Pedidos prioritarios', basic: '—', pro: '✅' },
  { feature: 'Anotaciones diarias en el calendario', basic: '—', pro: '✅' },
  { feature: 'Gráfica expandida y rankings completos', basic: 'Vista previa', pro: '✅' },
  { feature: 'Catálogo Digital 3D con fotos, PDF y QR único', basic: '—', pro: '✅' },
  { feature: 'Duplicar producto + precios al por mayor', basic: '—', pro: '✅' },
  { feature: 'Temas Premium degradados y colores personalizados', basic: '13 básicos', pro: '✅ Todos' },
  { feature: 'Exportar balance en Imagen HD y CSV (compatible con Excel)', basic: '—', pro: '✅' },
  { feature: 'Personajes de perfil + foto personalizada', basic: '16 avatares', pro: '34 + foto propia' },
]

const FAQS = [
  {
    q: '¿Puedo empezar completamente gratis?',
    a: 'Sí. El Plan Básico es gratis e incluye pedidos, inventario, las 3 cajas financieras, abonos, cotización rápida, comprobantes HD, 13 temas básicos, bloqueo por PIN o huella y 400 KB de nube.',
  },
  {
    q: '¿Funciona si me quedo sin internet?',
    a: 'Sí. Puedes crear tu cuenta, registrar pedidos, abonos e inventario sin conexión; cuando vuelvas a tener internet, tus datos esenciales se sincronizan automáticamente con la nube.',
  },
  {
    q: '¿Sirve si compro y revendo productos en lugar de fabricarlos?',
    a: 'Sí. En Configuración eliges entre "Creo desde 0" (con recetas de insumos y tiempos de producción) o "Compro y vendo" (control directo por unidades y medidas sin tiempos de alistamiento).',
  },
  {
    q: '¿Cómo ven mis clientes el Catálogo Digital 3D?',
    a: 'Con el Plan Pro generas un código QR único y un enlace web. Tus clientes lo abren desde cualquier celular, giran tus productos en 3D, voltean cada tarjeta para ver precio y te escriben directo a WhatsApp.',
  },
]

function WaveDivider({ from, to }) {
  return (
    <div style={{ background: from, lineHeight: 0 }}>
      <svg className="mbl-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M0,44 C360,115 1080,-18 1440,56 L1440,120 L0,120 Z"
          fill={to}
        />
        <path
          d="M0,44 C360,115 1080,-18 1440,56"
          fill="none"
          stroke="#0eb57d"
          strokeWidth="3"
        />
      </svg>
    </div>
  )
}

export default function WebLandingPage({ onOpenLogin, onOpenRegister }) {
  const pageRef = useRef(null)
  const simRef = useRef(null)
  const pinSectionRef = useRef(null)
  const cursorRef = useRef(null)
  const ringRef = useRef(null)

  const [simId, setSimId] = useState('bolso')
  const [accentTheme, setAccentTheme] = useState('#0eb57d')
  const [otpStep, setOtpStep] = useState(0)
  const [showAllFeatures, setShowAllFeatures] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [installPrompt, setInstallPrompt] = useState(null)
  const kpiRefs = useRef([])

  const currentSim = useMemo(
    () => SIM_PRODUCTS.find((p) => p.id === simId) || SIM_PRODUCTS[0],
    [simId]
  )

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => setOtpStep((s) => (s + 1) % 8), 550)
    return () => window.clearInterval(id)
  }, [])

  // Cursor personalizado en PC ([data-cursor])
  useEffect(() => {
    const cursorEl = cursorRef.current
    if (!cursorEl || window.innerWidth < 900) return undefined
    const onMove = (e) => {
      const target = e.target?.closest?.('[data-cursor]')
      if (target) {
        cursorEl.textContent = target.getAttribute('data-cursor') || ''
        cursorEl.style.opacity = '1'
        cursorEl.style.transform = `translate3d(${e.clientX + 14}px, ${e.clientY + 14}px, 0)`
      } else {
        cursorEl.style.opacity = '0'
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // GSAP + ScrollTrigger: Hero timeline, parallax, Strikes + X SVG, PlayStack depth, KPIs count-up, reveals y pin
  useGSAP(
    () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (reduced) return

      // 1. Anillo de progreso en botón Back-to-Top
      if (ringRef.current) {
        const len = 150
        gsap.set(ringRef.current, { strokeDasharray: len, strokeDashoffset: len })
        gsap.to(ringRef.current, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: pageRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        })
      }

      // 2. Hero coreografiado al cargar + desvanecimiento sutil al bajar
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      heroTl
        .from('.mbl-hero-sticker', { y: -20, opacity: 0, scale: 0.85, duration: 0.5, stagger: 0.08, ease: 'back.out(1.7)' })
        .from('.mbl-hero-title', { y: 36, opacity: 0, duration: 0.65 }, '-=0.25')
        .from('.mbl-hero-sub', { y: 20, opacity: 0, duration: 0.55 }, '-=0.35')
        .from('.mbl-hero-cta', { y: 16, opacity: 0, duration: 0.45, stagger: 0.08 }, '-=0.3')
        .from('.mbl-stamp-wrap', { scale: 0.78, opacity: 0, duration: 0.6, ease: 'back.out(1.4)' }, '-=0.45')

      gsap.to('.mbl-hero-grid', {
        y: -28,
        opacity: 0.35,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'center top',
          end: 'bottom top',
          scrub: true,
        },
      })

      // 3. Los 5 Strikes + trazado SVG de la X con reversa al subir
      gsap.from('.mbl-strike-card', {
        y: 38,
        opacity: 0,
        scale: 0.94,
        duration: 0.55,
        stagger: 0.09,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.mbl-strikes-grid',
          start: 'top 84%',
          toggleActions: 'play none none reverse',
        },
      })

      const xPaths = gsap.utils.toArray('.mbl-strike-x-path')
      xPaths.forEach((p) => {
        const len = p.getTotalLength?.() || 40
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len })
      })
      gsap.to(xPaths, {
        strokeDashoffset: 0,
        duration: 0.5,
        stagger: 0.09,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.mbl-strikes-grid',
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        },
      })

      // 4. PlayStack con profundidad real (Modo 01 se encoge/atenúa cuando Modo 02 sube)
      gsap.to('.mbl-play-card--emerald', {
        scale: 0.93,
        opacity: 0.52,
        ease: 'none',
        scrollTrigger: {
          trigger: '.mbl-play-card--white',
          start: 'top 85%',
          end: 'top 25%',
          scrub: 0.4,
        },
      })

      // 5. Tablero: curva SVG con scrub + conteo de los 5 KPIs
      const chartPath = pageRef.current?.querySelector('.mbl-growth-path')
      if (chartPath) {
        const totalLen = chartPath.getTotalLength?.() || 900
        gsap.set(chartPath, { strokeDasharray: totalLen, strokeDashoffset: totalLen })
        gsap.to(chartPath, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.mbl-panel-box',
            start: 'top 78%',
            end: 'bottom 65%',
            scrub: 0.5,
          },
        })
      }

      const kpiTargets = [420500, 185000, 1480000, 98000, 5]
      kpiTargets.forEach((targetVal, idx) => {
        const el = kpiRefs.current[idx]
        if (!el) return
        const obj = { val: 0 }
        gsap.to(obj, {
          val: targetVal,
          duration: 1.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.mbl-kpi-row',
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
          onUpdate: () => {
            const v = Math.round(obj.val)
            el.textContent = idx === 4 ? `${v} Pedidos` : formatCOP(v)
          },
        })
      })

      // 6. Pila de 14 stickers + revelados editoriales con reversa
      gsap.from('.mbl-trade-pill', {
        y: 22,
        opacity: 0,
        duration: 0.45,
        stagger: 0.035,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.mbl-trades-pile',
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
      })

      gsap.utils.toArray('.mbl-reveal').forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.62,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            toggleActions: 'play none none reverse',
          },
        })
      })

      // 7. Escena fijada (pin) en PC con foco progresivo
      const mm = gsap.matchMedia()
      mm.add('(min-width: 960px)', () => {
        if (!pinSectionRef.current) return
        const steps = gsap.utils.toArray('.mbl-pin-step')
        gsap.from(steps, {
          x: 40,
          opacity: 0,
          stagger: 0.4,
          scrollTrigger: {
            trigger: pinSectionRef.current,
            start: 'top 14%',
            end: '+=680',
            pin: true,
            scrub: 0.6,
          },
        })
      })
    },
    { scope: pageRef }
  )

  // Anime.js v4 en simulador de las 3 Cajas
  useEffect(() => {
    const root = simRef.current
    if (!root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const anim = animate(root.querySelectorAll('.mbl-sim-box'), {
      y: [12, 0],
      opacity: [0.5, 1],
      duration: 460,
      delay: stagger(80),
      ease: 'outQuint',
    })
    return () => anim?.pause?.()
  }, [simId])

  const galleryItems = useMemo(
    () =>
      CATALOG_DEMO_ITEMS.map((item) => {
        const finalPrice = item.discount > 0 ? item.discount : item.price
        return {
          id: item.id,
          front: (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: `linear-gradient(155deg, #0b1324 0%, #151e34 52%, ${item.color} 100%)`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
                textAlign: 'center',
                position: 'relative',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 14,
                  left: 14,
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 800,
                  background: 'rgba(255,255,255,0.16)',
                  color: '#ffffff',
                }}
              >
                {item.tag}
              </span>
              <div
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 20,
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  marginBottom: 12,
                }}
              >
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>Toca para voltear</div>
            </div>
          ),
          back: (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: '#0f172a',
                color: '#ffffff',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'center',
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 800, color: '#0eb57d', textTransform: 'uppercase' }}>
                Catálogo Digital 3D
              </span>
              <div>
                <div style={{ fontSize: 17, fontWeight: 800 }}>{item.name}</div>
                <div style={{ marginTop: 10, fontSize: 24, fontWeight: 900, color: '#34d399' }}>
                  {formatCOP(finalPrice)}
                </div>
                {item.discount > 0 && (
                  <div style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through' }}>
                    {formatCOP(item.price)}
                  </div>
                )}
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(14,181,125,0.18)', color: '#6ee7b7', fontSize: 12, fontWeight: 700 }}>
                Pedir por WhatsApp
              </div>
            </div>
          ),
        }
      }),
    []
  )

  const handleInstallApp = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    try {
      await installPrompt.userChoice
    } catch {}
    setInstallPrompt(null)
  }

  const otpDigits = ['4', '8', '2', '9', '1', '5']

  return (
    <div ref={pageRef} className="mbl" style={{ '--mbl-emerald': accentTheme }}>
      <div ref={cursorRef} className="mbl-cursor" aria-hidden="true" />

      {/* CHROME FLOTANTE SUPERIOR */}
      <header className="mbl-chrome">
        <div className="mbl-island">
          <a href="#hero" className="mbl-brand" data-cursor="INICIO">
            <span className="mbl-brand-badge">MB</span>
            <span>MY BALANCE</span>
          </a>

          <nav className="mbl-nav-links" aria-label="Navegación principal">
            <a href="#strikes">Problemas</a>
            <a href="#modos">2 Modos</a>
            <a href="#tablero">Tablero</a>
            <a href="#catalogo">Catálogo 3D</a>
            <a href="#planes">Planes</a>
          </nav>

          <div className="mbl-nav-actions">
            {installPrompt && (
              <button type="button" className="mbl-btn mbl-btn--sm mbl-btn--ghost-light" onClick={handleInstallApp}>
                Instalar App
              </button>
            )}
            <button type="button" className="mbl-btn mbl-btn--sm mbl-btn--ghost-light" onClick={onOpenLogin}>
              Iniciar sesión
            </button>
            <button
              type="button"
              className="mbl-btn mbl-btn--sm mbl-btn--emerald"
              data-cursor="GRATIS"
              onClick={onOpenRegister}
            >
              <span>Crear cuenta ↗</span>
            </button>
          </div>
        </div>
      </header>

      {/* 1. HERO (OSCURO) */}
      <section id="hero" className="mbl-surface--dark">
        <div className="mbl-wrap mbl-hero-grid">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
              <span className="mbl-sticker mbl-sticker--emerald mbl-hero-sticker" style={{ transform: 'rotate(-3deg)' }}>
                Gratis para empezar
              </span>
              <span className="mbl-sticker mbl-hero-sticker" style={{ transform: 'rotate(2deg)' }}>
                Funciona Offline
              </span>
              <span className="mbl-sticker mbl-hero-sticker" style={{ transform: 'rotate(-2deg)' }}>
                Android · iOS · PC
              </span>
            </div>

            <h1 className="mbl-h1 mbl-hero-title">
              LLEVA TU NEGOCIO POR LOS{' '}
              <span className="mbl-pill-highlight">NÚMEROS</span>, NO A OJO.
            </h1>

            <p className="mbl-hero-sub" style={{ margin: '22px 0 0', fontSize: 'clamp(16px, 1.9vw, 20px)', lineHeight: 1.55, color: '#cbd5e1', maxWidth: 660 }}>
              Cronograma automático, 3 cajas financieras, control de inventario al 30%, abonos y Catálogo Digital 3D
              con código QR en una sola app instalable.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 30 }}>
              <button
                type="button"
                className="mbl-btn mbl-btn--lg mbl-btn--emerald mbl-hero-cta"
                data-cursor="GRATIS"
                onClick={onOpenRegister}
              >
                <span>CREAR CUENTA GRATIS ↗</span>
              </button>
              <button
                type="button"
                className="mbl-btn mbl-btn--lg mbl-btn--ghost-light mbl-hero-cta"
                onClick={onOpenLogin}
              >
                Iniciar sesión
              </button>
            </div>
          </div>

          <div className="mbl-stamp-wrap">
            <div className="mbl-stamp">
              <div className="mbl-stamp-core">
                <span>MY</span>
                <span>BALANCE</span>
                <span style={{ fontSize: 10, opacity: 0.85, marginTop: 4 }}>100% REAL</span>
              </div>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#94a3b8', textAlign: 'center' }}>
              Creo desde 0 · Compro y vendo
            </div>
          </div>
        </div>

        <div className="mbl-marquee">
          <div className="mbl-marquee-track">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((txt, i) => (
              <span key={i} className="mbl-marquee-item">
                <span style={{ color: accentTheme }}>✦</span>
                <span>{txt}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider from="#0b0d09" to="#e6fff5" />

      {/* 2. LOS 5 STRIKES (MENTA CLARO) */}
      <section id="strikes" className="mbl-surface--mint">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow">● ¿Te suena familiar?</div>
          <h2 className="mbl-h2">
            Emprender ya es duro.{' '}
            <span className="mbl-pill-highlight">Tu plata</span> no debería ser un misterio.
          </h2>

          <div className="mbl-strikes-grid">
            {STRIKES.map((s) => (
              <div key={s.num} className={`mbl-strike-card mbl-strike-card--${s.variant}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.08em' }}>STRIKE {s.num}</span>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden="true">
                    <path className="mbl-strike-x-path" d="M5 5 L19 19" />
                    <path className="mbl-strike-x-path" d="M19 5 L5 19" />
                  </svg>
                </div>
                <p style={{ margin: '18px 0 0', fontSize: 15, fontWeight: 700, lineHeight: 1.45 }}>{s.text}</p>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 36, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div style={{ fontSize: 'clamp(20px, 2.5vw, 28px)', fontWeight: 900 }}>
              5 strikes. Es momento de poner cada peso en su caja.
            </div>
            <button type="button" className="mbl-btn mbl-btn--lg mbl-btn--dark" onClick={onOpenRegister}>
              <span>EQUILIBRAR MI NEGOCIO ↗</span>
            </button>
          </div>
        </div>
      </section>

      <WaveDivider from="#e6fff5" to="#0b0d09" />

      {/* 3. PLAYSTACK: 2 MODOS APILADOS AL SCROLL (OSCURO) */}
      <section id="modos" className="mbl-surface--dark">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow" style={{ color: accentTheme }}>● Dos modos, una sola app</div>
          <h2 className="mbl-h2">
            Se adapta a ti: <span className="mbl-pill-highlight">fabriques</span> o revendas.
          </h2>

          <div className="mbl-playstack">
            <div className="mbl-play-card mbl-play-card--emerald">
              <div>
                <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.08em' }}>MODO 01 · CREO DESDE 0</div>
                <h3 style={{ margin: '8px 0 12px', fontSize: 'clamp(26px, 3.2vw, 38px)', fontWeight: 900 }}>
                  Recetas, insumos y tiempos reales.
                </h3>
                <p style={{ margin: 0, fontSize: 15.5, fontWeight: 600, lineHeight: 1.55 }}>
                  Define qué materiales lleva cada producto, cuánto vale tu mano de obra y cuántas horas toma hacerlo.
                  Cada pedido descuenta insumos solo y te avisa al bajar del 30%.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="mbl-sticker" style={{ transform: 'rotate(-2deg)' }}>Descuento automático de insumos</div>
                <div className="mbl-sticker" style={{ transform: 'rotate(2deg)' }}>Horas productivas + Festivos</div>
                <div className="mbl-sticker" style={{ transform: 'rotate(-1deg)' }}>Alertas cristalinas al 30%</div>
              </div>
            </div>

            <div className="mbl-play-card mbl-play-card--white">
              <div>
                <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.08em', color: '#059669' }}>MODO 02 · COMPRO Y VENDO</div>
                <h3 style={{ margin: '8px 0 12px', fontSize: 'clamp(26px, 3.2vw, 38px)', fontWeight: 900 }}>
                  Directo al grano: costo, unidad y margen.
                </h3>
                <p style={{ margin: 0, fontSize: 15.5, fontWeight: 600, lineHeight: 1.55, color: '#334155' }}>
                  Oculta los tiempos de elaboración innecesarios. Compra por paquetes o rollos, vende por unidades y
                  activa precios automáticos al por mayor.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="mbl-sticker mbl-sticker--emerald" style={{ transform: 'rotate(2deg)' }}>Unidades y medidas exactas</div>
                <div className="mbl-sticker" style={{ transform: 'rotate(-2deg)' }}>Descuentos y Al por mayor</div>
                <div className="mbl-sticker" style={{ transform: 'rotate(1deg)' }}>Cambia de modo cuando quieras</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. TABLERO + SIMULADOR ANIME.JS (OSCURO) */}
      <section id="tablero" className="mbl-surface--dark">
        <div className="mbl-wrap" style={{ paddingTop: 28 }}>
          <div className="mbl-eyebrow" style={{ color: accentTheme }}>● Tu tablero de control</div>
          <h2 className="mbl-h2">5 KPIs en vivo y 3 Cajas que cuidan tu capital.</h2>

          <div ref={simRef} className="mbl-panel-box">
            <div className="mbl-kpi-row">
              {[
                { label: 'Inversión Disponible', val: '$ 420.500', color: '#818cf8' },
                { label: 'Mano de Obra', val: '$ 185.000', color: '#fbbf24' },
                { label: 'Ganancias Netas', val: '$ 1.480.000', color: accentTheme },
                { label: 'Por Cobrar', val: '$ 98.000', color: '#f87171' },
                { label: 'Pedidos en Cola', val: '5 Pedidos', color: '#e2e8f0' },
              ].map((k, idx) => (
                <div key={k.label} className="mbl-kpi-tile">
                  <div style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 700 }}>{k.label}</div>
                  <div
                    ref={(el) => {
                      kpiRefs.current[idx] = el
                    }}
                    style={{ fontSize: 20, fontWeight: 900, color: k.color, marginTop: 4 }}
                  >
                    {k.val}
                  </div>
                </div>
              ))}
            </div>

            <svg viewBox="0 0 1000 130" width="100%" height="110" style={{ display: 'block', marginBottom: 20 }} aria-hidden="true">
              <path
                className="mbl-growth-path"
                d="M 10 110 C 160 102, 260 66, 390 74 C 520 82, 660 28, 820 32 C 910 34, 960 12, 990 10"
                fill="none"
                stroke={accentTheme}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>

            <div className="mbl-sim-pills">
              {SIM_PRODUCTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`mbl-sim-pill ${simId === p.id ? 'is-active' : ''}`}
                  onClick={() => setSimId(p.id)}
                >
                  {p.name} · {formatCOP(p.price)}
                </button>
              ))}
            </div>

            <div className="mbl-sim-grid">
              {[
                { label: 'Inversión (Capital)', val: currentSim.inv, color: '#818cf8' },
                { label: 'Mano de Obra (Equipo)', val: currentSim.labor, color: '#fbbf24' },
                { label: 'Ganancia Neta (Utilidad)', val: currentSim.profit, color: accentTheme },
              ].map((b) => (
                <div key={b.label} className="mbl-sim-box">
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#cbd5e1' }}>{b.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: b.color, marginTop: 6 }}>{formatCOP(b.val)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#0b0d09" to="#e6fff5" />

      {/* 5. PILA DE 14 STICKERS + TABLA CONTRASTE (MENTA CLARO) */}
      <section className="mbl-surface--mint">
        <div className="mbl-wrap">
          <div style={{ textAlign: 'center' }}>
            <div className="mbl-eyebrow">● Hecho para emprendedores reales</div>
            <h2 className="mbl-h2">Sirve para lo que tú haces.</h2>
          </div>

          <div className="mbl-trades-pile">
            {TRADES_STICKERS.map((t) => (
              <span key={t.label} className="mbl-trade-pill" style={{ transform: `rotate(${t.tilt})` }}>
                {t.label}
              </span>
            ))}
          </div>

          <div className="mbl-contrast-grid mbl-reveal">
            <div className="mbl-contrast-col mbl-contrast-col--dark">
              <h3 style={{ margin: '0 0 16px', fontSize: 22, fontWeight: 900 }}>Llevarlo en cuaderno o chat</h3>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 14.5, color: '#cbd5e1' }}>
                <li>No sabes cuánto es ganancia y cuánto es capital</li>
                <li>Prometes entregas sin ver tu cola real de trabajo</li>
                <li>Olvidas abonos parciales y cobras de más o de menos</li>
                <li>Te enteras tarde de que se acabó un material</li>
              </ul>
            </div>

            <div className="mbl-contrast-col mbl-contrast-col--emerald">
              <h3 style={{ margin: '0 0 16px', fontSize: 22, fontWeight: 900 }}>Llevarlo en My Balance</h3>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 14.5, fontWeight: 700 }}>
                <li>Cada venta se divide sola en Inversión, Mano de Obra y Ganancia</li>
                <li>Cronograma Lista & Gantt con festivos y descansos</li>
                <li>Abonos ligados al cliente que restan del Por Cobrar al instante</li>
                <li>Alertas rojas al 30%, Comprobantes HD y Catálogo 3D con QR</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#e6fff5" to="#ffffff" />

      {/* 6. ESCENA FIJADA GSAP PIN (BLANCO PURO) */}
      <section ref={pinSectionRef} className="mbl-surface--white">
        <div className="mbl-wrap mbl-pin-grid">
          <div>
            <div className="mbl-eyebrow">● Precisión matemática</div>
            <h2 className="mbl-h2">
              Tu taller sin <span className="mbl-pill-highlight">caos</span> ni sorpresas.
            </h2>
            <p style={{ margin: '16px 0 0', fontSize: 16, lineHeight: 1.6, color: '#334155' }}>
              Desde que cotizas hasta que entregas y cobras el último peso, todo queda conectado automáticamente.
            </p>
          </div>

          <div className="mbl-pin-stage">
            <div className="mbl-pin-step">
              <strong>1 · Cotiza y agenda sin errores</strong>
              <p style={{ margin: '6px 0 0', fontSize: 14, color: '#334155' }}>
                Calcula precios y fecha real de entrega respetando bloques horarios y festivos sin descontar stock hasta
                confirmar.
              </p>
            </div>
            <div className="mbl-pin-step">
              <strong>2 · Alerta automática al 30%</strong>
              <p style={{ margin: '6px 0 0', fontSize: 14, color: '#334155' }}>
                Cuando un material baja del 30% de tu stock suficiente, salta la alerta flotante de cristal y destello
                en bordes.
              </p>
            </div>
            <div className="mbl-pin-step">
              <strong>3 · Abonos, Cobrar y Comprobante HD</strong>
              <p style={{ margin: '6px 0 0', fontSize: 14, color: '#334155' }}>
                Registra abonos vinculados al cliente; se suma a la caja elegida y se resta al instante del botón Cobrar.
              </p>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#ffffff" to="#0b0d09" />

      {/* 7. CATÁLOGO DIGITAL 3D + QR + PDF (OSCURO) */}
      <section id="catalogo" className="mbl-surface--dark">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow" style={{ color: accentTheme }}>● Catálogo Digital 3D + QR + PDF</div>
          <h2 className="mbl-h2">Tus productos en una galería 3D que vende sola.</h2>
          <p style={{ margin: '12px 0 28px', fontSize: 15.5, color: '#94a3b8', maxWidth: 680 }}>
            Pruébalo en vivo: desliza y toca una tarjeta para voltearla. Comparte tu catálogo por código QR único, enlace
            web o PDF ejecutivo.
          </p>

          <div
            className="mbl-reveal"
            data-cursor="GIRAR"
            style={{
              borderRadius: 26,
              padding: '24px 0 28px',
              background: '#121610',
              border: '1.5px solid rgba(255,255,255,0.12)',
              overflow: 'hidden',
            }}
          >
            <CircularGallery items={galleryItems} bend={2.0} />
          </div>
        </div>
      </section>

      <WaveDivider from="#0b0d09" to="#e6fff5" />

      {/* 8. PERSONALIZACIÓN EN VIVO + SEGURIDAD Y OFFLINE (MENTA CLARO) */}
      <section className="mbl-surface--mint">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow">● Personalización, seguridad y respaldo</div>
          <h2 className="mbl-h2">A tu estilo y bajo tu control.</h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 22 }}>
            {[
              { name: 'Esmeralda', color: '#0eb57d' },
              { name: 'Índigo', color: '#6366f1' },
              { name: 'Rosa', color: '#ec4899' },
              { name: 'Ámbar', color: '#f59e0b' },
            ].map((t) => (
              <button
                key={t.name}
                type="button"
                className="mbl-sticker"
                style={{
                  cursor: 'pointer',
                  background: accentTheme === t.color ? t.color : '#ffffff',
                }}
                onClick={() => setAccentTheme(t.color)}
              >
                ● {t.name}
              </button>
            ))}
          </div>

          <div className="mbl-bento-3 mbl-reveal">
            <div className="mbl-card-solid">
              <strong style={{ fontSize: 18 }}>PIN, huella o reconocimiento facial</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Protege el acceso en tu dispositivo y recupera tu cuenta con código OTP de 6 dígitos.
              </p>
              <div className="mbl-otp-row" aria-hidden="true">
                {otpDigits.map((d, i) => (
                  <span key={i} className="mbl-otp-box">
                    {i < otpStep ? d : '•'}
                  </span>
                ))}
              </div>
            </div>

            <div className="mbl-card-solid">
              <strong style={{ fontSize: 18 }}>Online y Offline (400 KB nube)</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Crea cuenta y trabaja sin internet; cuando vuelva la conexión se sincroniza con la nube para abrir tu
                cuenta en cualquier PC o celular.
              </p>
            </div>

            <div className="mbl-card-solid">
              <strong style={{ fontSize: 18 }}>Copia de seguridad .json</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Exporta e importa respaldos locales cuando quieras, incluso archivos recibidos por WhatsApp, con vista
                previa del archivo elegido.
              </p>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#e6fff5" to="#0b0d09" />

      {/* 9. PLANES CLAROS + DESPLEGABLE (OSCURO) */}
      <section id="planes" className="mbl-surface--dark">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow" style={{ color: accentTheme }}>● Planes claros</div>
          <h2 className="mbl-h2">Básico gratis. Pro 30 días cuando quieras escalar.</h2>

          <div className="mbl-plans-grid mbl-reveal">
            <div className="mbl-panel-box" style={{ marginTop: 0, display: 'flex', flexDirection: 'column' }}>
              <span className="mbl-sticker" style={{ alignSelf: 'flex-start' }}>Gratis</span>
              <h3 style={{ margin: '14px 0 6px', fontSize: 28, fontWeight: 900 }}>Básico</h3>
              <p style={{ margin: 0, fontSize: 14, color: '#94a3b8' }}>Todo lo esencial para organizar tu emprendimiento.</p>
              <ul style={{ margin: '18px 0 24px', paddingLeft: 18, lineHeight: 1.85, fontSize: 13.5, color: '#e2e8f0', flex: 1 }}>
                <li>Modos Creo desde 0 y Compro y vendo</li>
                <li>Pedidos, inventario, abonos y Vista Lista</li>
                <li>Inversión, Mano de Obra, Ganancia y Comprobantes HD</li>
                <li>13 Temas Básicos, 16 avatares y 400 KB nube</li>
              </ul>
              <button type="button" className="mbl-btn mbl-btn--white" style={{ width: '100%' }} onClick={onOpenRegister}>
                Crear cuenta gratis
              </button>
            </div>

            <PixelCard
              colors={['#a7f3d0', '#34d399', '#0EB57D']}
              glowColor="#0EB57D"
              gap={9}
              speed={24}
              pixelSize={2}
              opacity={0.68}
              trigger="always"
              theme="dark"
              radius={24}
            >
              <div style={{ padding: 28, display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
                <span className="mbl-sticker mbl-sticker--emerald" style={{ alignSelf: 'flex-start' }}>Pro · 30 días</span>
                <h3 style={{ margin: '14px 0 6px', fontSize: 28, fontWeight: 900, color: '#0EB57D' }}>Pro 30 días</h3>
                <p style={{ margin: 0, fontSize: 14, color: '#cbd5e1' }}>Potencia visual, catálogo 3D y analítica completa.</p>
                <ul style={{ margin: '18px 0 24px', paddingLeft: 18, lineHeight: 1.85, fontSize: 13.5, color: '#f8fafc', flex: 1 }}>
                  <li>Catálogo Digital 3D con fotos, PDF y QR único</li>
                  <li>Exportar balance en Imagen HD y CSV (compatible con Excel)</li>
                  <li>Vista Gantt, prioridad, notas diarias y Al por mayor</li>
                  <li>Temas Premium, Custom, foto propia y 34 avatares</li>
                </ul>
                <button
                  type="button"
                  className="mbl-btn mbl-btn--emerald"
                  style={{ width: '100%' }}
                  data-cursor="PRO"
                  onClick={onOpenRegister}
                >
                  <span>Empezar y probar Pro ↗</span>
                </button>
              </div>
            </PixelCard>
          </div>

          <div style={{ textAlign: 'center', marginTop: 22 }}>
            <button
              type="button"
              className="mbl-btn mbl-btn--ghost-light"
              onClick={() => setShowAllFeatures((s) => !s)}
            >
              {showAllFeatures ? 'Ocultar lista de funciones ↑' : 'Ver todas las funciones (11) ↓'}
            </button>
          </div>

          <div className={`mbl-compare-collapse ${showAllFeatures ? 'is-open' : ''}`}>
            <div>
              <div className="mbl-compare-wrap">
                <table className="mbl-compare-table">
                  <thead>
                    <tr>
                      <th>Función</th>
                      <th>Básico</th>
                      <th style={{ color: accentTheme }}>Pro 30 días</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE_ROWS.map((r) => (
                      <tr key={r.feature}>
                        <td style={{ fontWeight: 700 }}>{r.feature}</td>
                        <td style={{ color: '#94a3b8' }}>{r.basic}</td>
                        <td style={{ color: '#34d399', fontWeight: 800 }}>{r.pro}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#0b0d09" to="#ffffff" />

      {/* 10. FAQ (BLANCO PURO) */}
      <section className="mbl-surface--white">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow">● Preguntas frecuentes</div>
          <h2 className="mbl-h2" style={{ marginBottom: 28 }}>Dudas resueltas en segundos.</h2>

          {FAQS.map((f, idx) => {
            const isOpen = openFaq === idx
            return (
              <div key={f.q} className={`mbl-faq-item ${isOpen ? 'is-open' : ''}`}>
                <button type="button" className="mbl-faq-q" onClick={() => setOpenFaq(isOpen ? -1 : idx)}>
                  <span>{f.q}</span>
                  <span style={{ fontSize: 20 }}>{isOpen ? '−' : '+'}</span>
                </button>
                <div className="mbl-faq-collapse">
                  <div>
                    <div className="mbl-faq-a">{f.a}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 11. CIERRE FULL-BLEED EN VERDE #0EB57D */}
      <section className="mbl-surface--emerald">
        <div className="mbl-wrap" style={{ textAlign: 'center', paddingTop: 84, paddingBottom: 84 }}>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 22 }}>
            <span className="mbl-sticker" style={{ transform: 'rotate(-4deg)' }}>GRATIS</span>
            <span className="mbl-sticker" style={{ transform: 'rotate(3deg)' }}>3 CAJAS</span>
            <span className="mbl-sticker" style={{ transform: 'rotate(-2deg)' }}>QR 3D</span>
          </div>

          <h2 className="mbl-h1" style={{ fontSize: 'clamp(34px, 5.4vw, 66px)' }}>
            CADA PESO EN SU CAJA. ¿LISTO PARA TU{' '}
            <span className="mbl-pill-highlight mbl-pill-highlight--dark">BALANCE</span>?
          </h2>

          <p style={{ margin: '18px auto 0', fontSize: 17, fontWeight: 700, maxWidth: 620 }}>
            Crea tu cuenta en menos de 30 segundos o instálala como app en tu celular o computador.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 14, marginTop: 28 }}>
            <button
              type="button"
              className="mbl-btn mbl-btn--lg mbl-btn--dark"
              data-cursor="GRATIS"
              onClick={onOpenRegister}
            >
              <span>PROBAR GRATIS ↗</span>
            </button>
            <button type="button" className="mbl-btn mbl-btn--lg mbl-btn--white" onClick={onOpenLogin}>
              INICIAR SESIÓN ↗
            </button>
            {installPrompt && (
              <button type="button" className="mbl-btn mbl-btn--lg mbl-btn--white" onClick={handleInstallApp}>
                INSTALAR LA APP
              </button>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER OSCURO */}
      <footer className="mbl-surface--dark">
        <div className="mbl-wrap" style={{ paddingTop: 48, paddingBottom: 42, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <strong style={{ fontSize: 18 }}>MY BALANCE</strong>
            <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
              Finanzas, inventario, cronograma y catálogo 3D para emprendedores.
            </div>
          </div>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            © {new Date().getFullYear()} My Balance · Todos los derechos reservados
          </div>
        </div>
      </footer>

      {/* BOTÓN FLOTANTE VOLVER ARRIBA CON ANILLO DE PROGRESO */}
      <button
        type="button"
        className="mbl-back-top"
        aria-label="Volver arriba"
        data-cursor="SUBIR"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <svg className="mbl-ring" width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
          <circle cx="27" cy="27" r="24" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3" />
          <circle ref={ringRef} cx="27" cy="27" r="24" fill="none" stroke="#0eb57d" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>
    </div>
  )
}
