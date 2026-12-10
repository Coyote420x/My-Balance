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

const FAQS = [
  {
    q: '¿Puedo empezar completamente gratis?',
    a: 'Sí. El Plan Básico es gratis para siempre e incluye pedidos, inventario, las 3 cajas financieras, cotización rápida, comprobantes, 13 temas básicos, PIN/Huella y sincronización en la nube.',
  },
  {
    q: '¿Funciona si me quedo sin internet?',
    a: 'Totalmente. My Balance es 100% offline-first: puedes registrar ventas, pedidos y abonos sin conexión y todo se sincroniza automáticamente cuando vuelve el internet.',
  },
  {
    q: '¿Sirve si compro y revendo productos en lugar de fabricarlos?',
    a: 'Sí. Puedes elegir entre el modo "Creo desde 0" (con recetas de insumos y tiempos de producción) o "Compro y vendo" (control directo por unidades/medidas y márgenes).',
  },
  {
    q: '¿Cómo ven mis clientes el Catálogo Digital 3D?',
    a: 'Con el Plan Pro generas un código QR único y un enlace web. Tus clientes escanean el QR desde cualquier celular, giran tus productos en 3D y te escriben directo a WhatsApp.',
  },
]

export default function WebLandingPage({ onOpenLogin, onOpenRegister }) {
  const pageRef = useRef(null)
  const simRef = useRef(null)
  const [wordIdx, setWordIdx] = useState(0)
  const [simId, setSimId] = useState('bolso')
  const [bizMode, setBizMode] = useState('create')
  const [openFaq, setOpenFaq] = useState(0)
  const [installPrompt, setInstallPrompt] = useState(null)

  const currentSim = useMemo(
    () => SIM_PRODUCTS.find((p) => p.id === simId) || SIM_PRODUCTS[0],
    [simId]
  )

  // Capturar prompt de instalación PWA en navegador web
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  // Rotación de palabra en el titular Hero
  useEffect(() => {
    const id = window.setInterval(() => {
      setWordIdx((i) => (i + 1) % AUDIENCE_WORDS.length)
    }, 2600)
    return () => window.clearInterval(id)
  }, [])

  // GSAP + ScrollTrigger: progreso superior, hero floats y revelaciones al hacer scroll
  useGSAP(
    () => {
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
        y: 26,
        opacity: 0,
        duration: 0.78,
        stagger: 0.1,
        ease: 'power3.out',
      })

      gsap.to('.mb-landing__float-card', {
        y: -10,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        stagger: 0.35,
        ease: 'sine.inOut',
      })

      gsap.utils.toArray('.mb-landing__reveal-section').forEach((sec) => {
        gsap.from(sec, {
          y: 34,
          opacity: 0,
          duration: 0.72,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sec,
            start: 'top 84%',
            once: true,
          },
        })
      })
    },
    { scope: pageRef }
  )

  // Anime.js v4: animación de cables SVG + barras de las 3 cajas al cambiar el producto del simulador
  useEffect(() => {
    const root = simRef.current
    if (!root) return undefined

    const boxesAnim = animate(root.querySelectorAll('.mb-landing__sim-box'), {
      y: [12, 0],
      opacity: [0.5, 1],
      duration: 480,
      delay: stagger(75),
      ease: 'outQuint',
    })

    const pathsAnim = animate(root.querySelectorAll('.sim-flow-path'), {
      strokeDashoffset: [180, 0],
      duration: 900,
      delay: stagger(110),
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

  return (
    <div ref={pageRef} className="mb-landing">
      <div className="mb-landing__aurora" aria-hidden="true" />
      <div className="mb-landing__progress" aria-hidden="true" />

      {/* 1. NAVBAR FLOTANTE APPLE GLASS */}
      <div className="mb-landing__nav-wrap">
        <nav className="mb-landing__nav" aria-label="Navegación principal">
          <a href="#inicio" className="mb-landing__brand">
            <span className="mb-landing__brand-mark">MB</span>
            <span>My Balance</span>
          </a>

          <div className="mb-landing__links">
            <a href="#cajas">3 Cajas</a>
            <a href="#modos">Modos</a>
            <a href="#cronograma">Cronograma</a>
            <a href="#catalogo">Catálogo 3D</a>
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
              tint="#0EB57D"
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

      {/* 2. HERO CON ESCENA THREE.JS 3D */}
      <section id="inicio" className="mb-landing__section mb-landing__section--hero">
        <div>
          <div className="mb-landing__shiny-badge mb-landing__hero-reveal">
            <span className="mb-landing__shiny-dot" />
            <span>Finanzas, Producción y Catálogo 3D en una sola app</span>
          </div>

          <h1 className="mb-landing__h1 mb-landing__hero-reveal">
            El sistema inteligente para{' '}
            <span key={wordIdx} className="mb-landing__rotating">
              {AUDIENCE_WORDS[wordIdx]}
            </span>{' '}
            que quieren ver su ganancia real.
          </h1>

          <p className="mb-landing__lead mb-landing__hero-reveal">
            Deja de mezclar tu capital con tus utilidades. My Balance divide cada venta en{' '}
            <strong style={{ color: '#ffffff' }}>Inversión, Mano de Obra y Ganancia</strong>, descuenta tu inventario
            solo y calcula tus fechas exactas de entrega.
          </p>

          <div className="mb-landing__hero-ctas mb-landing__hero-reveal">
            <SpecularButton
              radius={14}
              tint="#0EB57D"
              tintOpacity={0.95}
              lineColor="#a7f3d0"
              baseColor="#059669"
              textColor="#ffffff"
              autoAnimate
              followMouse
              style={{ padding: '14px 24px', fontSize: 15, fontWeight: 800, boxShadow: '0 14px 32px rgba(14,181,125,0.34)' }}
              onClick={onOpenRegister}
            >
              Comenzar gratis ahora
            </SpecularButton>
            <button
              type="button"
              className="mb-landing__btn-ghost"
              style={{ padding: '14px 22px', fontSize: 14.5 }}
              onClick={onOpenLogin}
            >
              Ya tengo cuenta
            </button>
          </div>

          <div className="mb-landing__hero-stats mb-landing__hero-reveal">
            <div>
              <div className="mb-landing__stat-val">3 Cajas</div>
              <div className="mb-landing__stat-lbl">Capital, equipo y ganancia</div>
            </div>
            <div>
              <div className="mb-landing__stat-val">100%</div>
              <div className="mb-landing__stat-lbl">Funciona sin internet</div>
            </div>
            <div>
              <div className="mb-landing__stat-val">QR 3D</div>
              <div className="mb-landing__stat-lbl">Catálogo interactivo</div>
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

      {/* 3. SIMULADOR INTERACTIVO ANIME.JS DE LAS 3 CAJAS */}
      <section id="cajas" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker">Control Financiero Inteligente</span>
        <h2 className="mb-landing__h2">Nunca más te gastes el capital de tu negocio.</h2>
        <p className="mb-landing__sub">
          Prueba aquí mismo cómo My Balance reparte automáticamente cada venta o abono entre tus 3 cajas y actualiza
          lo que falta por cobrar.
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
            <path className="sim-flow-path" d="M 300 4 C 300 32, 500 22, 500 50" fill="none" stroke="#0eb57d" strokeWidth="2.5" strokeDasharray="180" />
          </svg>

          <div className="mb-landing__sim-grid">
            {[
              { label: 'Inversión (Capital)', val: currentSim.inv, color: '#6366f1', desc: 'Reservado para reponer insumos o mercancía.' },
              { label: 'Mano de Obra (Equipo)', val: currentSim.labor, color: '#f59e0b', desc: 'Pago justo por tu tiempo o tus colaboradores.' },
              { label: 'Ganancia Neta (Utilidad)', val: currentSim.profit, color: '#0eb57d', desc: 'Dinero libre real que ganó tu negocio.' },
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
      </section>

      {/* 4. DOS MODOS DE EMPRENDIMIENTO */}
      <section id="modos" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker">Adaptado a tu realidad</span>
        <h2 className="mb-landing__h2">Funciona igual de bien si fabricas o si revendes.</h2>
        <p className="mb-landing__sub">
          Cambia entre los dos modos de negocio cuando quieras desde Configuración.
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
                { title: 'Recetas de insumos', desc: 'Define qué materiales y cantidades lleva cada producto. Al agendar un pedido, se descuentan solos.' },
                { title: 'Tiempos productivos', desc: 'Indica cuántas horas toma fabricarlo para que el cronograma calcule la fecha exacta de entrega.' },
                { title: 'Alertas al 30%', desc: 'Recibe alertas cristalinas y notificación cuando un material baja del 30% de tu stock suficiente.' },
              ]
            : [
                { title: 'Unidades y medidas reales', desc: 'Compra por paquetes, rollos o cajas y descuenta automáticamente cada unidad que vendes.' },
                { title: 'Sin tiempos innecesarios', desc: 'Interfaz limpia enfocada en costo de compra, precio de venta, descuentos y utilidad inmediata.' },
                { title: 'Control de reposición', desc: 'Sabe exactamente qué productos se están agotando antes de perder una venta.' },
              ]
          ).map((card) => (
            <div key={card.title} className="mb-landing__card">
              <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff' }}>{card.title}</div>
              <p style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.6, color: '#94a3b8' }}>{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. CRONOGRAMA & FLUJO DE PEDIDOS */}
      <section id="cronograma" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker">Producción & Entregas</span>
        <h2 className="mb-landing__h2">Tu taller y tus entregas con precisión matemática.</h2>
        <p className="mb-landing__sub">
          Olvídate de prometer fechas imposibles. My Balance calcula tu cola real respetando tus horarios y festivos.
        </p>

        <div className="mb-landing__steps-grid">
          {[
            { num: '01', title: 'Cotización rápida', desc: 'Calcula precios, abonos sugeridos y fecha estimada sin descontar inventario, lista para enviar por WhatsApp.' },
            { num: '02', title: 'Cronograma Lista & Gantt', desc: 'Ordena tus pedidos automáticamente según tu horario laboral, días de descanso y festivos de tu país.' },
            { num: '03', title: 'Abonos y Por Cobrar', desc: 'Registra abonos parciales vinculados a cada cliente; el saldo pendiente se actualiza al instante.' },
            { num: '04', title: 'Comprobantes HD', desc: 'Genera recibos elegantes con el nombre de tu empresa listos para compartir con tu cliente.' },
          ].map((s) => (
            <div key={s.num} className="mb-landing__card">
              <div style={{ fontSize: 12, fontWeight: 900, color: '#0eb57d', letterSpacing: '0.08em' }}>PASO {s.num}</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', marginTop: 8 }}>{s.title}</div>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, lineHeight: 1.58, color: '#94a3b8' }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. PRUEBA EN VIVO DEL CATÁLOGO DIGITAL 3D */}
      <section id="catalogo" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker">Catálogo Digital 3D + QR</span>
        <h2 className="mb-landing__h2">Tus productos en una galería 3D que vende sola.</h2>
        <p className="mb-landing__sub">
          Pruébalo ahora mismo: desliza la galería y toca cualquier tarjeta para voltearla. Así verán tus clientes tu
          catálogo al escanear tu código QR o abrir tu enlace.
        </p>

        <div className="mb-landing__catalog-demo">
          <CircularGallery items={galleryItems} bend={2.0} />
          <div style={{ textAlign: 'center', fontSize: 12.5, color: '#94a3b8', marginTop: 8, padding: '0 16px' }}>
            Desliza para girar · Toca la tarjeta central para ver precio y botón de WhatsApp
          </div>
        </div>
      </section>

      {/* 7. BENTO GRID DE POTENCIA TOTAL */}
      <section className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker">Todo incluido</span>
        <h2 className="mb-landing__h2">Diseñada con obsesión por cada detalle.</h2>

        <div className="mb-landing__bento">
          <div className="mb-landing__card">
            <div style={{ fontSize: 12, fontWeight: 800, color: '#0eb57d' }}>ANALÍTICA EJECUTIVA</div>
            <h3 style={{ margin: '8px 0', fontSize: 19, fontWeight: 800 }}>Gráficas y Rankings</h3>
            <p style={{ margin: 0, fontSize: 14, color: '#94a3b8', lineHeight: 1.6 }}>
              Visualiza tu rendimiento semanal, mensual y anual, tus productos más vendidos y mejores clientes con acceso
              directo a WhatsApp.
            </p>
          </div>

          <div className="mb-landing__card">
            <div style={{ fontSize: 12, fontWeight: 800, color: '#818cf8' }}>OFFLINE + NUBE</div>
            <h3 style={{ margin: '8px 0', fontSize: 19, fontWeight: 800 }}>Tu negocio en cualquier dispositivo</h3>
            <p style={{ margin: 0, fontSize: 14, color: '#94a3b8', lineHeight: 1.6 }}>
              Abre tu cuenta en tu celular o computador con sincronización inteligente en la nube y respaldo local en
              archivo `.json`.
            </p>
          </div>

          <div className="mb-landing__card">
            <div style={{ fontSize: 12, fontWeight: 800, color: '#f59e0b' }}>SEGURIDAD & ESTILO</div>
            <h3 style={{ margin: '8px 0', fontSize: 19, fontWeight: 800 }}>PIN, Huella y Temas</h3>
            <p style={{ margin: 0, fontSize: 14, color: '#94a3b8', lineHeight: 1.6 }}>
              Protege tus finanzas con bloqueo biométrico o PIN y personaliza tu app con 13 temas básicos, degradados
              Premium o colores propios.
            </p>
          </div>
        </div>
      </section>

      {/* 8. PLANES CLAROS + FAQ + CTA FINAL */}
      <section id="planes" className="mb-landing__section mb-landing__reveal-section">
        <span className="mb-landing__kicker">Planes Transparentes</span>
        <h2 className="mb-landing__h2">Empieza gratis hoy. Crece cuando quieras.</h2>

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
              Gratis para siempre
            </span>
            <h3 style={{ margin: '14px 0 4px', fontSize: 28, fontWeight: 900 }}>Básico</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8' }}>Todo lo esencial para organizar tu emprendimiento.</p>
            <ul style={{ margin: '18px 0 22px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#e2e8f0', flex: 1 }}>
              <li>✓ Modos Creo desde 0 y Compro y vendo</li>
              <li>✓ Pedidos, inventario, abonos y Vista Lista</li>
              <li>✓ Inversión, Mano de Obra, Ganancia y Comprobantes</li>
              <li>✓ Cotización rápida, PIN/Huella y 13 Temas Básicos</li>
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
              <h3 style={{ margin: '14px 0 4px', fontSize: 28, fontWeight: 900, color: '#0EB57D' }}>Pro</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#cbd5e1' }}>Herramientas avanzadas para vender más y lucir profesional.</p>
              <ul style={{ margin: '18px 0 22px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#f8fafc', flex: 1 }}>
                <li>✓ Catálogo Digital 3D con fotos, PDF y QR único</li>
                <li>✓ Exportar Balance en Imagen HD y Excel (.csv)</li>
                <li>✓ Analítica completa, gráfica ampliada y rankings</li>
                <li>✓ Temas Premium, Custom, foto propia y 18 avatares Pro</li>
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

        {/* Preguntas frecuentes */}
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
                    <span style={{ color: '#0eb57d', fontSize: 18 }}>{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && <div className="mb-landing__faq-a">{f.a}</div>}
                </div>
              )
            })}
          </div>
        </div>

        {/* CTA Final */}
        <div className="mb-landing__final-cta" style={{ marginTop: 64 }}>
          <h2 className="mb-landing__h2">Toma el control real de tu emprendimiento hoy.</h2>
          <p className="mb-landing__sub" style={{ margin: '12px auto 0', textAlign: 'center' }}>
            Crea tu cuenta en menos de 30 segundos y empieza a organizar pedidos, finanzas e inventario sin complicaciones.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 26 }}>
            <SpecularButton
              radius={14}
              tint="#0EB57D"
              tintOpacity={0.95}
              lineColor="#a7f3d0"
              baseColor="#059669"
              textColor="#ffffff"
              autoAnimate
              followMouse
              style={{ padding: '14px 28px', fontSize: 15, fontWeight: 800 }}
              onClick={onOpenRegister}
            >
              Crear mi cuenta gratis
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
