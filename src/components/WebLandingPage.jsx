import { useGSAP } from '@gsap/react'
import { animate, stagger } from 'animejs'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatCOP } from '../lib/storage'
import CircularGallery from './CircularGallery'
import LandingHero3D from './LandingHero3D'
import PixelCard from './PixelCard'
import SpecularButton from './SpecularButton'
import './WebLandingPage.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const AUDIENCE_WORDS = ['creadores', 'emprendedores', 'tiendas', 'marcas propias', 'talleres']

const TRUST_ITEMS = [
  'PWA instalable (Android, iOS y PC)',
  'Funciona sin internet + sincroniza al conectar',
  'Cronograma automático con festivos',
  '3 Cajas: Inversión, Mano de Obra y Ganancia',
  'Catálogo Digital 3D + QR + PDF',
  'Comprobantes HD y exportación CSV',
  'Bloqueo por PIN o huella',
]

const SIM_PRODUCTS = [
  { id: 'bolso', name: 'Bolso tejido', price: 120000, inv: 42000, labor: 28000, profit: 50000 },
  { id: 'torta', name: 'Torta personalizada', price: 95000, inv: 34000, labor: 21000, profit: 40000 },
  { id: 'tenis', name: 'Tenis (Compro y vendo)', price: 180000, inv: 110000, labor: 10000, profit: 60000 },
]

const LANDING_THEMES = [
  { id: 'emerald', name: 'Esmeralda Pro', accent: '#0eb57d', accent2: '#5b5ce6' },
  { id: 'indigo', name: 'Índigo Clásico', accent: '#6366f1', accent2: '#0eb57d' },
  { id: 'rose', name: 'Rosa Neón', accent: '#ec4899', accent2: '#8b5cf6' },
  { id: 'amber', name: 'Ámbar Dorado', accent: '#f59e0b', accent2: '#0eb57d' },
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
    a: 'Sí. Puedes crear tu cuenta, registrar pedidos, abonos e inventario sin conexión; cuando vuelvas a tener internet, tus datos primordiales se sincronizan automáticamente con la nube.',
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

export default function WebLandingPage({ onOpenLogin, onOpenRegister }) {
  const pageRef = useRef(null)
  const simRef = useRef(null)
  const [wordIdx, setWordIdx] = useState(0)
  const [simId, setSimId] = useState('bolso')
  const [bizMode, setBizMode] = useState('create')
  const [themeId, setThemeId] = useState('emerald')
  const [otpStep, setOtpStep] = useState(0)
  const [openFaq, setOpenFaq] = useState(0)
  const [installPrompt, setInstallPrompt] = useState(null)

  const currentSim = useMemo(
    () => SIM_PRODUCTS.find((p) => p.id === simId) || SIM_PRODUCTS[0],
    [simId]
  )
  const currentTheme = useMemo(
    () => LANDING_THEMES.find((t) => t.id === themeId) || LANDING_THEMES[0],
    [themeId]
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
    const id = window.setInterval(() => setWordIdx((i) => (i + 1) % AUDIENCE_WORDS.length), 2600)
    return () => window.clearInterval(id)
  }, [])

  // Bucle sutil de 6 dígitos OTP en sección Seguridad
  useEffect(() => {
    const id = window.setInterval(() => setOtpStep((s) => (s + 1) % 8), 550)
    return () => window.clearInterval(id)
  }, [])

  // GSAP + ScrollTrigger respetando prefers-reduced-motion
  useGSAP(
    () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (reduced) return

      gsap.to('.mb-landing__progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: pageRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      })

      gsap.from('.mb-landing__hero-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.72,
        stagger: 0.09,
        ease: 'power3.out',
      })

      gsap.to('.mb-landing__float-card', {
        y: -9,
        duration: 2.5,
        repeat: -1,
        yoyo: true,
        stagger: 0.35,
        ease: 'sine.inOut',
      })

      gsap.utils.toArray('.mb-landing__reveal-section').forEach((sec) => {
        gsap.from(sec, {
          y: 30,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sec,
            start: 'top 85%',
            once: true,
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

    const boxesAnim = animate(root.querySelectorAll('.mb-landing__sim-box'), {
      y: [12, 0],
      opacity: [0.55, 1],
      duration: 460,
      delay: stagger(75),
      ease: 'outQuint',
    })
    const pathsAnim = animate(root.querySelectorAll('.sim-flow-path'), {
      strokeDashoffset: [180, 0],
      duration: 850,
      delay: stagger(100),
      ease: 'outCubic',
    })
    return () => {
      boxesAnim?.pause?.()
      pathsAnim?.pause?.()
    }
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
                  backdropFilter: 'blur(8px)',
                }}
              >
                {item.tag}
              </span>
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: 22,
                  background: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  marginBottom: 14,
                }}
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>
                Toca para voltear
              </div>
            </div>
          ),
          back: (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: 'linear-gradient(160deg, #0f172a 0%, #1e293b 100%)',
                color: '#ffffff',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'center',
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#0eb57d', textTransform: 'uppercase' }}>
                Catálogo Digital 3D
              </span>
              <div>
                <div style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.25 }}>{item.name}</div>
                <div style={{ marginTop: 10, fontSize: 24, fontWeight: 900, color: '#34d399' }}>
                  {formatCOP(finalPrice)}
                </div>
                {item.discount > 0 && (
                  <div style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through' }}>
                    {formatCOP(item.price)}
                  </div>
                )}
              </div>
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'rgba(14, 181, 125, 0.16)',
                  border: '1px solid rgba(14, 181, 125, 0.35)',
                  color: '#6ee7b7',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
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

  const otpSample = ['4', '8', '2', '9', '1', '5']

  return (
    <div
      ref={pageRef}
      className="mb-landing"
      style={{
        '--land-accent': currentTheme.accent,
        '--land-accent-2': currentTheme.accent2,
      }}
    >
      <div className="mb-landing__aurora" aria-hidden="true" />
      <div className="mb-landing__progress" aria-hidden="true" />

      {/* 1. NAVBAR FLOTANTE CON EFECTO CRISTAL */}
      <div className="mb-landing__nav-wrap">
        <nav className="mb-landing__nav" aria-label="Navegación principal">
          <a href="#inicio" className="mb-landing__brand">
            <span
              className="mb-landing__brand-mark"
              style={{ background: `linear-gradient(135deg, ${currentTheme.accent} 0%, ${currentTheme.accent2} 100%)` }}
            >
              MB
            </span>
            <span>My Balance</span>
          </a>

          <div className="mb-landing__links">
            <a href="#modos">Modos</a>
            <a href="#modulos">Módulos</a>
            <a href="#catalogo">Catálogo 3D</a>
            <a href="#temas">Temas</a>
            <a href="#seguridad">Seguridad</a>
            <a href="#planes">Planes</a>
          </div>

          <div className="mb-landing__nav-actions">
            {installPrompt && (
              <button type="button" className="mb-landing__btn-ghost" onClick={handleInstallApp}>
                Instalar App
              </button>
            )}
            <button type="button" className="mb-landing__btn-ghost" onClick={onOpenLogin}>
              Iniciar sesión
            </button>
            <SpecularButton
              radius={999}
              tint={currentTheme.accent}
              tintOpacity={0.94}
              lineColor="#a7f3d0"
              baseColor="#059669"
              textColor="#ffffff"
              autoAnimate
              followMouse
              style={{ padding: '9px 16px', fontSize: 13, fontWeight: 800 }}
              onClick={onOpenRegister}
            >
              Crear cuenta
            </SpecularButton>
          </div>
        </nav>
      </div>

      {/* 2. HERO */}
      <section id="inicio" className="mb-landing__section mb-landing__section--hero">
        <div>
          <div className="mb-landing__shiny-badge mb-landing__hero-reveal">
            <span className="mb-landing__shiny-dot" style={{ background: currentTheme.accent }} />
            <span>PWA instalable en Android, iOS y PC · Online y Offline</span>
          </div>

          <h1 className="mb-landing__h1 mb-landing__hero-reveal">
            Tu negocio en equilibrio para{' '}
            <span key={wordIdx} className="mb-landing__rotating">
              {AUDIENCE_WORDS[wordIdx]}
            </span>{' '}
            con cronograma, finanzas y catálogo 3D.
          </h1>

          <p className="mb-landing__lead mb-landing__hero-reveal">
            Controla <strong style={{ color: '#ffffff' }}>Inversión, Mano de Obra, Ganancias, Por Cobrar y Pedidos en Cola</strong>{' '}
            en un solo lugar. Se adapta a si fabricas desde cero o compras y vendes.
          </p>

          <div className="mb-landing__hero-ctas mb-landing__hero-reveal">
            <SpecularButton
              radius={14}
              tint={currentTheme.accent}
              tintOpacity={0.95}
              lineColor="#a7f3d0"
              baseColor="#059669"
              textColor="#ffffff"
              autoAnimate
              followMouse
              style={{ padding: '14px 24px', fontSize: 15, fontWeight: 800, boxShadow: '0 14px 32px rgba(14,181,125,0.34)' }}
              onClick={onOpenRegister}
            >
              Probar gratis ahora
            </SpecularButton>
            <button
              type="button"
              className="mb-landing__btn-ghost"
              style={{ padding: '14px 22px', fontSize: 14.5 }}
              onClick={onOpenLogin}
            >
              Iniciar sesión
            </button>
          </div>

          <div className="mb-landing__hero-stats mb-landing__hero-reveal">
            <div>
              <div className="mb-landing__stat-val">5 KPIs</div>
              <div className="mb-landing__stat-lbl">Cajas y cola en vivo</div>
            </div>
            <div>
              <div className="mb-landing__stat-val">34</div>
              <div className="mb-landing__stat-lbl">Avatares + foto propia</div>
            </div>
            <div>
              <div className="mb-landing__stat-val">400 KB</div>
              <div className="mb-landing__stat-lbl">Nube + respaldo .json</div>
            </div>
          </div>
        </div>

        <div className="mb-landing__hero-visual">
          <LandingHero3D />
          <div className="mb-landing__float-card mb-landing__float-card--1">
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>GANANCIA NETA</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#34d399', marginTop: 2 }}>$ 1.480.000</div>
          </div>
          <div className="mb-landing__float-card mb-landing__float-card--2">
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>CRONOGRAMA</div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#ffffff', marginTop: 2 }}>Entrega: Vie 17:00</div>
          </div>
          <div className="mb-landing__float-card mb-landing__float-card--3">
            <div style={{ fontSize: 10.5, color: '#fbbf24', fontWeight: 700 }}>INVENTARIO</div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>Alerta automática 30%</div>
          </div>
        </div>
      </section>

      {/* 3. FRANJA DE CONFIANZA Y TECNOLOGÍA (MARQUEE INFINITO) */}
      <div className="mb-landing__marquee" aria-label="Capacidades de My Balance">
        <div className="mb-landing__marquee-track">
          {[...TRUST_ITEMS, ...TRUST_ITEMS].map((item, i) => (
            <span key={i} className="mb-landing__marquee-item">
              <span style={{ color: currentTheme.accent }}>●</span>
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 4. LOS DOS MODOS DE EMPRENDIMIENTO */}
      <section id="modos" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker" style={{ color: currentTheme.accent }}>Dos modos de emprendimiento</span>
        <h2 className="mb-landing__h2">La interfaz cambia según cómo trabajas.</h2>
        <p className="mb-landing__sub">
          Elige tu modo al iniciar y cámbialo en caliente cuando quieras desde Configuración.
        </p>

        <div className="mb-landing__mode-switch">
          <button
            type="button"
            className={`mb-landing__mode-btn ${bizMode === 'create' ? 'is-active' : ''}`}
            onClick={() => setBizMode('create')}
          >
            Creo desde 0
          </button>
          <button
            type="button"
            className={`mb-landing__mode-btn ${bizMode === 'resell' ? 'is-active' : ''}`}
            onClick={() => setBizMode('resell')}
          >
            Compro y vendo
          </button>
        </div>

        <div className="mb-landing__mode-grid">
          {(bizMode === 'create'
            ? [
                { title: 'Recetas de insumos', desc: 'Registra materias primas con stock actual, cantidad suficiente, paquete de reposición y unidad de medida.' },
                { title: 'Tiempos productivos y mano de obra', desc: 'Define horas de fabricación, costo de inversión y mano de obra para agendar entregas reales.' },
                { title: 'Alertas al bajar del 30%', desc: 'Indicador rojo en inventario, notificación con efecto cristal y destello rojo suave en bordes.' },
              ]
            : [
                { title: 'Unidades y medidas reales', desc: 'Compra por paquetes, rollos o cajas y descuenta automáticamente cada unidad que vendes.' },
                { title: 'Sin campos de tiempo innecesarios', desc: 'Oculta los tiempos de alistamiento para enfocarte en costo de compra, precio, descuentos y margen.' },
                { title: 'Al por mayor automático (Pro)', desc: 'Configura cantidad mínima y precio mayorista para que cotizaciones y pedidos lo apliquen solos.' },
              ]
          ).map((card) => (
            <div key={card.title} className="mb-landing__card">
              <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff' }}>{card.title}</div>
              <p style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.6, color: '#94a3b8' }}>{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. RECORRIDO POR MÓDULOS + SIMULADOR DE LAS 3 CAJAS */}
      <section id="modulos" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker" style={{ color: currentTheme.accent }}>Módulos principales</span>
        <h2 className="mb-landing__h2">Panel, Cronograma, Inventario y Finanzas conectados.</h2>
        <p className="mb-landing__sub">
          Prueba cómo se divide cada venta en las 3 cajas y recorre los módulos clave de la app.
        </p>

        <div ref={simRef} className="mb-landing__sim-shell">
          <div className="mb-landing__sim-pills">
            {SIM_PRODUCTS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`mb-landing__sim-pill ${simId === p.id ? 'is-active' : ''}`}
                onClick={() => setSimId(p.id)}
              >
                {p.name} · {formatCOP(p.price)}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 600 54" width="100%" height="54" style={{ display: 'block', marginBottom: 4 }} aria-hidden="true">
            <path className="sim-flow-path" d="M 300 4 C 300 32, 100 22, 100 50" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeDasharray="180" />
            <path className="sim-flow-path" d="M 300 4 L 300 50" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="180" />
            <path className="sim-flow-path" d="M 300 4 C 300 32, 500 22, 500 50" fill="none" stroke={currentTheme.accent} strokeWidth="2.5" strokeDasharray="180" />
          </svg>

          <div className="mb-landing__sim-grid">
            {[
              { label: 'Inversión (Capital)', val: currentSim.inv, color: '#6366f1', desc: 'Reservado para reponer materiales o mercancía.' },
              { label: 'Mano de Obra (Equipo)', val: currentSim.labor, color: '#f59e0b', desc: 'Pago justo por tu trabajo o el de tu equipo.' },
              { label: 'Ganancia Neta (Utilidad)', val: currentSim.profit, color: currentTheme.accent, desc: 'Utilidad libre real que ganó tu negocio.' },
            ].map((b) => {
              const pct = Math.round((b.val / currentSim.price) * 100)
              return (
                <div key={b.label} className="mb-landing__sim-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#cbd5e1' }}>{b.label}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 800, color: b.color }}>{pct}%</span>
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#ffffff', marginTop: 8 }}>
                    {formatCOP(b.val)}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>{b.desc}</div>
                  <div className="mb-landing__sim-bar-track">
                    <div className="mb-landing__sim-bar-fill" style={{ width: `${pct}%`, background: b.color }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="mb-landing__steps-grid">
          {[
            { num: '01', title: 'Cronograma Lista & Gantt', desc: 'Calcula fecha y hora exacta de entrega respetando bloques laborales, descansos y festivos por país, con Pedidos Prioritarios (Pro).' },
            { num: '02', title: 'Cotización rápida', desc: 'Calcula precios, abonos sugeridos y fecha estimada según tu cola real sin descontar inventario, lista para WhatsApp.' },
            { num: '03', title: 'Abonos y Por Cobrar', desc: 'Registra Egresos, Ingresos o Abonos vinculados a clientes con saldo pendiente; actualiza Por Cobrar y el cronograma al instante.' },
            { num: '04', title: 'Comprobantes HD y CSV', desc: 'Genera recibos en imagen de alta definición y exporta tu balance en Imagen HD o CSV (compatible con Excel).' },
          ].map((s) => (
            <div key={s.num} className="mb-landing__card">
              <div style={{ fontSize: 12, fontWeight: 900, color: currentTheme.accent, letterSpacing: '0.08em' }}>MÓDULO {s.num}</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', marginTop: 8 }}>{s.title}</div>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, lineHeight: 1.58, color: '#94a3b8' }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. CATÁLOGO DIGITAL 3D + QR + PDF */}
      <section id="catalogo" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker" style={{ color: currentTheme.accent }}>Catálogo Digital 3D + QR + PDF</span>
        <h2 className="mb-landing__h2">Tus productos en una galería 3D que vende sola.</h2>
        <p className="mb-landing__sub">
          Desliza la galería y toca la tarjeta central para voltearla. Comparte tu catálogo por código QR único, enlace
          público o PDF ejecutivo.
        </p>

        <div className="mb-landing__catalog-demo">
          <CircularGallery items={galleryItems} bend={2.0} />
          <div style={{ textAlign: 'center', fontSize: 12.5, color: '#94a3b8', marginTop: 8, padding: '0 16px' }}>
            Desliza para girar · Toca la tarjeta central para ver precio, oferta y botón de WhatsApp
          </div>
        </div>
      </section>

      {/* 7. PERSONALIZACIÓN EN VIVO (TEMAS Y AVATARES) */}
      <section id="temas" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker" style={{ color: currentTheme.accent }}>Personalización en vivo</span>
        <h2 className="mb-landing__h2">Haz que la app combine con tu marca.</h2>
        <p className="mb-landing__sub">
          Prueba cambiar el color de acento aquí mismo. Dentro de My Balance tienes Modo Claro/Oscuro/Automático, 13
          temas básicos, temas premium con degradados, colores personalizados y 34 avatares (16 gratis + 18 Pro + foto
          propia).
        </p>

        <div className="mb-landing__theme-swatches">
          {LANDING_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`mb-landing__swatch ${themeId === t.id ? 'is-active' : ''}`}
              onClick={() => setThemeId(t.id)}
            >
              <span className="mb-landing__swatch-dot" style={{ background: t.accent }} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 8. SEGURIDAD, ACCESO Y OFFLINE */}
      <section id="seguridad" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker" style={{ color: currentTheme.accent }}>Acceso, seguridad y respaldo</span>
        <h2 className="mb-landing__h2">Tus datos siempre disponibles y protegidos en tu dispositivo.</h2>

        <div className="mb-landing__bento">
          <div className="mb-landing__card">
            <div style={{ fontSize: 12, fontWeight: 800, color: currentTheme.accent }}>BLOQUEO EN DISPOSITIVO</div>
            <h3 style={{ margin: '8px 0', fontSize: 18, fontWeight: 800 }}>PIN, huella o reconocimiento facial</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8', lineHeight: 1.6 }}>
              Protege el acceso a tu app con PIN o biometría, además de recuperación de cuenta mediante código OTP de 6
              dígitos.
            </p>
            <div className="mb-landing__otp-row" aria-hidden="true">
              {otpSample.map((d, i) => (
                <span key={i} className="mb-landing__otp-box">
                  {i < otpStep ? d : '•'}
                </span>
              ))}
            </div>
          </div>

          <div className="mb-landing__card">
            <div style={{ fontSize: 12, fontWeight: 800, color: '#818cf8' }}>ONLINE Y OFFLINE</div>
            <h3 style={{ margin: '8px 0', fontSize: 18, fontWeight: 800 }}>Trabaja sin internet y sincroniza</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8', lineHeight: 1.6 }}>
              Crea cuenta y registra operaciones incluso sin conexión. Al reconectarte, sincroniza tus datos esenciales
              (hasta 400 KB en nube) para abrir tu cuenta en cualquier PC o celular.
            </p>
          </div>

          <div className="mb-landing__card">
            <div style={{ fontSize: 12, fontWeight: 800, color: '#f59e0b' }}>RESPALDO LOCAL</div>
            <h3 style={{ margin: '8px 0', fontSize: 18, fontWeight: 800 }}>Copia de seguridad .json</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8', lineHeight: 1.6 }}>
              Exporta e importa copias de seguridad locales en cualquier momento (incluso archivos recibidos por WhatsApp)
              con vista previa del nombre del archivo elegido.
            </p>
          </div>
        </div>
      </section>

      {/* 9. PLANES BÁSICO VS PRO + TABLA COMPARATIVA */}
      <section id="planes" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker" style={{ color: currentTheme.accent }}>Planes claros</span>
        <h2 className="mb-landing__h2">Básico gratis para empezar. Pro 30 días para escalar.</h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 20,
            marginTop: 32,
          }}
        >
          <div className="mb-landing__card" style={{ display: 'flex', flexDirection: 'column', padding: 26 }}>
            <span style={{ alignSelf: 'flex-start', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: 'rgba(255,255,255,0.08)', color: '#e2e8f0' }}>
              Gratis
            </span>
            <h3 style={{ margin: '14px 0 4px', fontSize: 28, fontWeight: 900 }}>Básico</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8' }}>Todo lo esencial para organizar tu emprendimiento.</p>
            <ul style={{ margin: '18px 0 22px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#e2e8f0', flex: 1 }}>
              <li>✓ Modos Creo desde 0 y Compro y vendo</li>
              <li>✓ Pedidos, inventario, abonos y Vista Lista</li>
              <li>✓ Inversión, Mano de Obra, Ganancia y Comprobantes HD</li>
              <li>✓ Cotización rápida, PIN/huella y 13 Temas Básicos</li>
              <li>✓ Uso offline, 400 KB nube y copia local (.json)</li>
            </ul>
            <button type="button" className="mb-landing__btn-ghost" style={{ width: '100%', padding: '13px 18px', fontSize: 14 }} onClick={onOpenRegister}>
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
            radius={22}
          >
            <div style={{ padding: 26, display: 'flex', flexDirection: 'column', height: '100%', width: '100%', boxSizing: 'border-box' }}>
              <span style={{ alignSelf: 'flex-start', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: 'rgba(14,181,125,0.18)', color: '#0EB57D', border: '1px solid rgba(14,181,125,0.4)' }}>
                Plan Pro · 30 días
              </span>
              <h3 style={{ margin: '14px 0 4px', fontSize: 28, fontWeight: 900, color: '#0EB57D' }}>Pro 30 días</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#cbd5e1' }}>Herramientas avanzadas para vender más y lucir profesional.</p>
              <ul style={{ margin: '18px 0 22px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#f8fafc', flex: 1 }}>
                <li>✓ Catálogo Digital 3D con fotos, PDF y QR único</li>
                <li>✓ Exportar Balance en Imagen HD y CSV (compatible con Excel)</li>
                <li>✓ Analítica completa, gráfica ampliada y rankings</li>
                <li>✓ Temas Premium, Custom, foto propia y 34 avatares</li>
                <li>✓ Al por mayor, Vista Gantt, prioridad y notas diarias</li>
              </ul>
              <SpecularButton
                radius={14}
                tint="#0EB57D"
                tintOpacity={0.95}
                lineColor="#a7f3d0"
                baseColor="#059669"
                textColor="#ffffff"
                autoAnimate
                followMouse
                style={{ width: '100%', padding: '13px 18px', fontSize: 14, fontWeight: 800 }}
                onClick={onOpenRegister}
              >
                Empezar y probar Pro
              </SpecularButton>
            </div>
          </PixelCard>
        </div>

        <div className="mb-landing__compare-wrap">
          <table className="mb-landing__compare-table">
            <thead>
              <tr>
                <th>Función</th>
                <th>Básico</th>
                <th style={{ color: '#0eb57d' }}>Pro 30 días</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td style={{ color: '#e2e8f0', fontWeight: 600 }}>{row.feature}</td>
                  <td style={{ color: '#94a3b8' }}>{row.basic}</td>
                  <td style={{ color: '#34d399', fontWeight: 700 }}>{row.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 10. FAQ */}
        <div style={{ marginTop: 64 }}>
          <h3 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Preguntas frecuentes</h3>
          <div className="mb-landing__faq-list">
            {FAQS.map((f, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={f.q} className="mb-landing__faq-item">
                  <button
                    type="button"
                    className="mb-landing__faq-q"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{f.q}</span>
                    <span style={{ color: currentTheme.accent, fontSize: 18 }}>{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && <div className="mb-landing__faq-a">{f.a}</div>}
                </div>
              )
            })}
          </div>
        </div>

        {/* 11. CIERRE (CTA FINAL + INSTALAR PWA) */}
        <div className="mb-landing__final-cta" style={{ marginTop: 64 }}>
          <h2 className="mb-landing__h2">Organiza tu negocio con My Balance hoy mismo.</h2>
          <p className="mb-landing__sub" style={{ margin: '12px auto 0', textAlign: 'center' }}>
            Crea tu cuenta en menos de 30 segundos o instálala como app en tu celular o computador.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 26 }}>
            <SpecularButton
              radius={14}
              tint={currentTheme.accent}
              tintOpacity={0.95}
              lineColor="#a7f3d0"
              baseColor="#059669"
              textColor="#ffffff"
              autoAnimate
              followMouse
              style={{ padding: '14px 28px', fontSize: 15, fontWeight: 800 }}
              onClick={onOpenRegister}
            >
              Probar gratis
            </SpecularButton>
            {installPrompt && (
              <button
                type="button"
                className="mb-landing__btn-ghost"
                style={{ padding: '14px 22px', fontSize: 14.5 }}
                onClick={handleInstallApp}
              >
                Instalar la app
              </button>
            )}
            <button
              type="button"
              className="mb-landing__btn-ghost"
              style={{ padding: '14px 22px', fontSize: 14.5 }}
              onClick={onOpenLogin}
            >
              Iniciar sesión
            </button>
          </div>
        </div>
      </section>

      <footer className="mb-landing__footer">
        <div>
          <strong style={{ color: '#ffffff' }}>My Balance</strong> · Gestión inteligente para emprendedores
        </div>
        <div>© {new Date().getFullYear()} My Balance</div>
      </footer>
    </div>
  )
}
