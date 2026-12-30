import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef, useState } from 'react'
import { formatCOP } from '../lib/storage'
import './LandingLoopsiiSections.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const SIM_ITEMS = [
  { id: 'bolso', name: 'Bolso', price: 120000, inv: 42000, labor: 28000, profit: 50000 },
  { id: 'torta', name: 'Torta', price: 95000, inv: 34000, labor: 21000, profit: 40000 },
  { id: 'tenis', name: 'Reventa', price: 180000, inv: 110000, labor: 10000, profit: 60000 },
]

function MiniBoxesPreview() {
  const [selected, setSelected] = useState('bolso')
  const cur = SIM_ITEMS.find((i) => i.id === selected) || SIM_ITEMS[0]
  return (
    <div className="mbl-lstack__stage">
      <div>
        <div className="mbl-mini-head">
          <span>Reparto automático</span>
          <span style={{ color: '#059669' }}>{formatCOP(cur.price)}</span>
        </div>
        <div className="mbl-mini-pills">
          {SIM_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mbl-mini-pill ${selected === item.id ? 'is-on' : ''}`}
              onClick={() => setSelected(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mbl-mini-boxes">
        <div className="mbl-mini-box">
          <small>Inversión</small>
          <strong style={{ color: '#15b881' }}>{formatCOP(cur.inv)}</strong>
          <div className="mbl-mini-bar"><i style={{ width: `${Math.round((cur.inv / cur.price) * 100)}%`, background: '#15b881' }} /></div>
        </div>
        <div className="mbl-mini-box">
          <small>Mano de obra</small>
          <strong style={{ color: '#d97706' }}>{formatCOP(cur.labor)}</strong>
          <div className="mbl-mini-bar"><i style={{ width: `${Math.round((cur.labor / cur.price) * 100)}%`, background: '#f59e0b' }} /></div>
        </div>
        <div className="mbl-mini-box">
          <small>Ganancia</small>
          <strong style={{ color: '#047857' }}>{formatCOP(cur.profit)}</strong>
          <div className="mbl-mini-bar"><i style={{ width: `${Math.round((cur.profit / cur.price) * 100)}%`, background: '#059669' }} /></div>
        </div>
      </div>

      <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 12, background: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700, border: '1px solid rgba(11,13,9,0.06)' }}>
        <span style={{ color: '#475569' }}>Comprobante HD + Excel</span>
        <span style={{ color: '#059669' }}>Listo para compartir ✓</span>
      </div>
    </div>
  )
}

function MiniModesPreview() {
  const [mode, setMode] = useState('create')
  return (
    <div className="mbl-lstack__stage">
      <div>
        <div className="mbl-mini-head">
          <span>Modo del negocio</span>
          <span style={{ color: '#4d7c0f' }}>{mode === 'create' ? 'Fabricación' : 'Reventa'}</span>
        </div>
        <div className="mbl-mini-pills">
          <button type="button" className={`mbl-mini-pill ${mode === 'create' ? 'is-on' : ''}`} onClick={() => setMode('create')}>
            Creo desde 0
          </button>
          <button type="button" className={`mbl-mini-pill ${mode === 'resell' ? 'is-on' : ''}`} onClick={() => setMode('resell')}>
            Compro y vendo
          </button>
        </div>
      </div>

      <div style={{ background: '#ffffff', borderRadius: 16, padding: 16, border: '1px solid rgba(11,13,9,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 15 }}>{mode === 'create' ? 'Bolso Aurora tejido' : 'Tenis Urban Pro'}</strong>
          <span style={{ fontSize: 11, fontWeight: 800, padding: '4px 9px', borderRadius: 999, background: '#ecfccb', color: '#3f6212' }}>
            {mode === 'create' ? '2 h productivas' : 'Al por mayor'}
          </span>
        </div>
        <div style={{ marginTop: 12, display: 'grid', gap: 8, fontSize: 12.5, color: '#334155', fontWeight: 600 }}>
          {mode === 'create' ? (
            <>
              <div>• Receta: 2 m Hilo + 1 Broche + 1 Correa</div>
              <div>• Descuento automático de insumos al agendar</div>
              <div style={{ color: '#d97706' }}>• Alerta inteligente al bajar del 30%</div>
            </>
          ) : (
            <>
              <div>• Precio unitario: $ 180.000 · Costo: $ 110.000</div>
              <div>• Desde 6 uds: precio mayorista automático</div>
              <div style={{ color: '#059669' }}>• Control directo de stock por unidades</div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MiniGanttPreview() {
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Cronograma · Vista Gantt</span>
        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 11 }}>
          Festivos automáticos
        </span>
      </div>

      <div className="mbl-mini-gantt">
        {[
          { title: 'Sara · Bolso Aurora', tag: 'Prioritario', left: '6%', width: '42%', color: '#15b881' },
          { title: 'Valentina · Strap Luna', tag: 'Programado', left: '34%', width: '36%', color: '#0ea5e9' },
          { title: 'Lucía · Pedido x3', tag: 'En cola', left: '58%', width: '36%', color: '#f59e0b' },
        ].map((row) => (
          <div key={row.title} className="mbl-mini-gantt-row">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
              <span>{row.title}</span>
              <span style={{ color: '#64748b', fontSize: 11 }}>{row.tag}</span>
            </div>
            <div className="mbl-mini-gantt-track">
              <span className="mbl-mini-gantt-bar" style={{ left: row.left, width: row.width, background: row.color }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: '#64748b', padding: '0 4px' }}>
        <span>Lun</span><span>Mar</span><span style={{ color: '#0b0d09' }}>Mié · Hoy</span><span>Jue</span><span>Vie</span>
      </div>
    </div>
  )
}

function MiniCatalogPreview() {
  const [flipped, setFlipped] = useState(false)
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Catálogo 3D + QR</span>
        <button type="button" className="mbl-mini-pill" onClick={() => setFlipped((f) => !f)}>
          {flipped ? 'Ver frente' : 'Voltear 3D ↻'}
        </button>
      </div>

      <div className="mbl-mini-flip-wrap" onClick={() => setFlipped((f) => !f)}>
        <div className={`mbl-mini-flip ${flipped ? 'is-flipped' : ''}`}>
          <div className="mbl-mini-flip-face mbl-mini-flip-face--front">
            <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', fontSize: 11, fontWeight: 800 }}>
              OFERTA · QR ÚNICO
            </span>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>Bolso Circular</div>
              <div style={{ fontSize: 12, opacity: 0.82, marginTop: 4 }}>Toca la tarjeta para ver precio y pedir</div>
            </div>
          </div>
          <div className="mbl-mini-flip-face mbl-mini-flip-face--back">
            <div style={{ fontSize: 11, fontWeight: 800, color: '#34d399', textTransform: 'uppercase' }}>Catálogo Oficial</div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>Bolso Circular</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#34d399', marginTop: 4 }}>$ 105.000</div>
              <div style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through' }}>$ 120.000</div>
            </div>
            <div style={{ textAlign: 'center', padding: '8px 12px', borderRadius: 10, background: '#15b881', color: '#ffffff', fontSize: 12, fontWeight: 800 }}>
              Pedir por WhatsApp →
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniSecurityPreview() {
  const [accent, setAccent] = useState('#15b881')
  const swatches = ['#15b881', '#c53364', '#2563ab', '#d97706']
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Seguridad & Personalización</span>
        <span style={{ color: '#059669' }}>Cifrado activo</span>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ background: '#ffffff', borderRadius: 14, padding: 14, border: '1px solid rgba(11,13,9,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <strong style={{ fontSize: 13.5, display: 'block' }}>PIN PBKDF2 + Huella</strong>
            <small style={{ color: '#64748b', fontSize: 11.5 }}>Auto-bloqueo por inactividad</small>
          </div>
          <span style={{ width: 32, height: 32, borderRadius: 10, background: accent, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 900 }}>✓</span>
        </div>

        <div style={{ background: '#ffffff', borderRadius: 14, padding: 14, border: '1px solid rgba(11,13,9,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <strong style={{ fontSize: 13.5, display: 'block' }}>Modo Offline + Nube</strong>
            <small style={{ color: '#64748b', fontSize: 11.5 }}>Respaldos .json en 1 clic</small>
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#059669' }}>Sincronizado</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>Prueba un tema:</span>
        <div style={{ display: 'flex', gap: 8 }}>
          {swatches.map((col) => (
            <button
              key={col}
              type="button"
              aria-label={`Tema ${col}`}
              onClick={() => setAccent(col)}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: col,
                border: accent === col ? '2.5px solid #0b0d09' : '2px solid #ffffff',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const STACK_CARDS = [
  {
    num: '01 / 05',
    title: 'Tus 3 Cajas y reportes HD',
    desc: 'Cada venta se divide sola en Inversión, Mano de Obra y Ganancia Neta para que nunca mezcles tu capital.',
    accent: 'linear-gradient(145deg, #0d7a56 0%, #15b881 100%)',
    bullets: [
      'Control exacto en Transferencia y Efectivo',
      'Comprobantes de pago adaptados a tu tema',
      'Exporta tu balance en Imagen HD y Excel (.csv)',
      'Abonos y saldos pendientes siempre claros',
    ],
    preview: <MiniBoxesPreview />,
  },
  {
    num: '02 / 05',
    title: 'Fabriques o revendas, se adapta',
    desc: 'Elige entre taller con recetas e insumos o venta directa por unidades y cambia cuando tu negocio crezca.',
    accent: 'linear-gradient(145deg, #11223b 0%, #15805d 100%)',
    bullets: [
      'Modo Creo desde 0 con recetas y horas reales',
      'Alertas automáticas al bajar del 30% de stock',
      'Modo Compro y vendo con margen directo',
      'Precios automáticos al por mayor y descuentos',
    ],
    preview: <MiniModesPreview />,
  },
  {
    num: '03 / 05',
    title: 'Cronograma, Gantt y cotizador',
    desc: 'Promete fechas reales de entrega con cálculo automático según tu horario laboral y los festivos de tu país.',
    accent: 'linear-gradient(145deg, #0f172a 0%, #0d9488 100%)',
    bullets: [
      'Vista Lista y Vista Gantt en tiempo real',
      'Pedidos prioritarios y reprogramación ágil',
      'Calendario con festivos y anotaciones diarias',
      'Cotización rápida antes de agendar un pedido',
    ],
    preview: <MiniGanttPreview />,
  },
  {
    num: '04 / 05',
    title: 'Catálogo Digital 3D con QR',
    desc: 'Comparte tus productos en una galería 3D interactiva sin que tus clientes instalen nada.',
    accent: 'linear-gradient(145deg, #064e3b 0%, #15b881 100%)',
    bullets: [
      'Código QR único y enlace web para compartir',
      'Tarjetas 3D volteables con botón de WhatsApp',
      'Exportación instantánea en PDF ejecutivo',
      'Muestra ofertas y oculta agotados en 1 toque',
    ],
    preview: <MiniCatalogPreview />,
  },
  {
    num: '05 / 05',
    title: 'Sin internet, cifrada y a tu estilo',
    desc: 'Sigue vendiendo incluso sin señal; tu información viaja protegida y sincronizada en todos tus equipos.',
    accent: 'linear-gradient(145deg, #0b0d09 0%, #11223b 100%)',
    bullets: [
      'Funciona 100% offline y sincroniza al reconectar',
      'Bloqueo por PIN cifrado, huella y auto-bloqueo',
      'Copias de seguridad locales en archivo .json',
      '13 Temas Básicos, Degradados Premium y Custom',
    ],
    preview: <MiniSecurityPreview />,
  },
]

const DIAL_CARDS = [
  {
    num: '01',
    tag: 'INICIO',
    badge: '15 DÍAS',
    color: 'linear-gradient(145deg, #11223b 0%, #1d4d6b 100%)',
    title: 'Prueba gratuita',
    bullets: [
      'Pedidos, inventario, 3 cajas y comprobantes HD.',
      'Modos Creo desde 0 y Compro y vendo incluidos.',
      '13 Temas Básicos, PIN/huella y nube sin costo.',
    ],
    cta: 'Empezar prueba gratis →',
    action: 'register',
  },
  {
    num: '02',
    tag: 'ESCALA',
    badge: 'PRO 30D',
    color: 'linear-gradient(145deg, #065f46 0%, #15b881 100%)',
    title: 'Plan Pro 30 días',
    bullets: [
      'Incluye todo lo de la prueba gratuita.',
      'Catálogo Digital 3D con QR único y PDF.',
      'Balance HD/Excel, Gantt, Al por mayor y Temas Premium.',
    ],
    cta: 'Crear cuenta y probar Pro →',
    action: 'register',
  },
  {
    num: '03',
    tag: 'APP PWA',
    badge: '10 SEG',
    color: 'linear-gradient(145deg, #0f172a 0%, #0d9488 100%)',
    title: 'Instálala en cualquier equipo',
    bullets: [
      'Android: Chrome → Menú (⋮) → Instalar aplicación.',
      'iPhone / iPad: Safari → Compartir → Agregar a inicio.',
      'PC / Mac: 1 clic desde tu navegador sin descargas pesadas.',
    ],
    cta: 'Instalar o abrir app →',
    action: 'install',
  },
  {
    num: '04',
    tag: 'CONTROL',
    badge: '100% TUYO',
    color: 'linear-gradient(145deg, #0b0d09 0%, #11223b 100%)',
    title: 'Tus datos siempre bajo control',
    bullets: [
      'Trabaja offline y sincroniza entre celular y PC.',
      'Exporta copias .json y compártelas por WhatsApp.',
      'Cancela o cambia de plan cuando quieras sin ataduras.',
    ],
    cta: 'Ya tengo cuenta →',
    action: 'login',
  },
]

const LEGAL_TILES = [
  {
    id: 'privacy',
    title: 'Política de Privacidad',
    desc: 'Qué datos guardamos, cómo los protegemos y tu derecho a exportar o eliminar tu cuenta en cualquier momento.',
    bg: '#15b881',
    ink: '#0b0d09',
    geoColor: '#0b0d09',
    geo: (
      <svg viewBox="0 0 140 80" fill="currentColor" aria-hidden="true">
        <circle cx="24" cy="40" r="24" />
        <ellipse cx="64" cy="40" rx="20" ry="24" />
        <ellipse cx="98" cy="40" rx="14" ry="24" />
        <ellipse cx="122" cy="40" rx="8" ry="24" />
        <ellipse cx="135" cy="40" rx="3" ry="24" />
      </svg>
    ),
  },
  {
    id: 'terms',
    title: 'Términos y Condiciones',
    desc: 'Reglas claras de uso, prueba gratuita de 15 días, Plan Pro de 30 días y respaldos locales.',
    bg: '#11223b',
    ink: '#ffffff',
    geoColor: '#34d399',
    geo: (
      <svg viewBox="0 0 100 80" fill="currentColor" aria-hidden="true">
        <g className="mbl-geo-spin" style={{ transformOrigin: '42px 42px' }}>
          <rect x="35" y="10" width="14" height="64" />
          <rect x="35" y="10" width="14" height="64" transform="rotate(60 42 42)" />
          <rect x="35" y="10" width="14" height="64" transform="rotate(120 42 42)" />
        </g>
      </svg>
    ),
  },
  {
    id: 'security',
    title: 'Seguridad y Cifrado',
    desc: 'PIN y acceso offline cifrados con PBKDF2-SHA256, bloqueo por inactividad y aislamiento RLS en la nube.',
    bg: '#e6fff5',
    ink: '#11223b',
    geoColor: '#11223b',
    geo: (
      <svg viewBox="0 0 100 80" fill="currentColor" aria-hidden="true">
        <path d="M16 74 A58 58 0 0 1 74 16 L74 44 A30 30 0 0 0 44 74 Z" />
      </svg>
    ),
  },
  {
    id: 'register',
    title: 'Crear cuenta gratis',
    desc: 'Activa tu prueba gratuita de 15 días en menos de 30 segundos y lleva tu negocio por los números.',
    bg: '#ffffff',
    ink: '#11223b',
    geoColor: '#15b881',
    geo: (
      <svg viewBox="0 0 120 80" fill="currentColor" aria-hidden="true">
        <rect x="10" y="22" width="46" height="46" rx="12" />
        <circle cx="82" cy="45" r="23" />
      </svg>
    ),
  },
  {
    id: 'login',
    title: 'Iniciar sesión',
    desc: 'Entra con tu correo, usuario, teléfono o cuenta de Google desde cualquier computador o celular.',
    bg: '#16253b',
    ink: '#f8fafc',
    geoColor: '#6ee7b7',
    geo: (
      <svg viewBox="0 0 120 80" fill="currentColor" aria-hidden="true">
        <polygon points="14,70 46,16 78,70" />
        <circle cx="92" cy="52" r="18" />
      </svg>
    ),
  },
  {
    id: 'contact',
    title: 'Soporte y Contacto',
    desc: '¿Dudas o sugerencias? Escríbenos a mybalanceservices@gmail.com y te respondemos directamente.',
    bg: '#a7f3d0',
    ink: '#0b0d09',
    geoColor: '#0b0d09',
    geo: (
      <svg viewBox="0 0 120 80" fill="currentColor" aria-hidden="true">
        <rect x="12" y="18" width="90" height="22" rx="11" />
        <rect x="12" y="48" width="58" height="22" rx="11" />
      </svg>
    ),
  },
]

export default function LandingLoopsiiSections({
  onAuthTransition,
  onOpenLegal,
  installPrompt,
  onInstallApp,
}) {
  const rootRef = useRef(null)
  const stackCardsRef = useRef([])
  const stackDimsRef = useRef([])
  const dialRef = useRef(null)
  const dialStageRef = useRef(null)
  const dialRingTicksRef = useRef(null)
  const legalTilesRef = useRef([])

  useGSAP(
    () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (reduced) return

      // 1. Sección 4: Tarjetas apiladas con profundidad 3D, escala progresiva y velo oscuro
      const cards = stackCardsRef.current.filter(Boolean)
      const dims = stackDimsRef.current
      cards.forEach((card, i) => {
        if (i >= cards.length - 1) return
        const nextCard = cards[i + 1]
        const remaining = cards.length - 1 - i
        const targetScale = Math.max(0.82, 1 - remaining * 0.042)
        const targetDim = Math.min(0.3, remaining * 0.075)

        gsap.to(card, {
          scale: targetScale,
          rotateX: -7.5,
          ease: 'none',
          scrollTrigger: {
            trigger: nextCard,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        })

        if (dims[i]) {
          gsap.to(dims[i], {
            opacity: targetDim,
            ease: 'none',
            scrollTrigger: {
              trigger: nextCard,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          })
        }
      })

      // 2. Sección 5: Rueda / Arco circular giratorio con el scroll
      const dialEl = dialRef.current
      const stageEl = dialStageRef.current
      if (dialEl && stageEl) {
        const isSmall = window.innerWidth <= 600
        const stepDeg = isSmall ? 44 : 38
        const maxRot = -(DIAL_CARDS.length - 1) * stepDeg

        ScrollTrigger.create({
          trigger: dialEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const rot = self.progress * maxRot
            stageEl.style.setProperty('--dial-wheel', rot.toFixed(3))
            if (dialRingTicksRef.current) {
              dialRingTicksRef.current.style.strokeDashoffset = `${(-rot * 15.6).toFixed(2)}px`
            }
          },
        })
      }

      // 3. Cierre Legal: Entrada 3D escalonada de las tarjetas geométricas
      const tiles = legalTilesRef.current.filter(Boolean)
      if (tiles.length) {
        gsap.from(tiles, {
          rotateX: -22,
          y: 36,
          opacity: 0,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.mbl-llegal__grid',
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        })
      }
    },
    { scope: rootRef }
  )

  const handleDialAction = (action) => {
    if (action === 'install') {
      if (installPrompt && onInstallApp) onInstallApp()
      else onAuthTransition('register')
    } else if (action === 'login') {
      onAuthTransition('login')
    } else {
      onAuthTransition('register')
    }
  }

  const handleTileClick = (id) => {
    if (id === 'privacy' || id === 'terms' || id === 'security') {
      onOpenLegal?.(id)
    } else if (id === 'register') {
      onAuthTransition('register')
    } else if (id === 'login') {
      onAuthTransition('login')
    } else if (id === 'contact') {
      window.location.href = 'mailto:mybalanceservices@gmail.com?subject=Soporte%20My%20Balance'
    }
  }

  return (
    <div ref={rootRef} className="mbl-loopsii-wrap">
      {/* SECCIÓN 4 · TARJETAS APILADAS 3D */}
      <section id="funciones" className="mbl-lstack">
        <div className="mbl-lcontainer">
          <div className="mbl-lstack__head">
            <span className="mbl-leyebrow mbl-leyebrow--dark">● Todo en una sola app</span>
            <h2 className="mbl-lstack__title">Cada herramienta real en su lugar.</h2>
          </div>

          <div className="mbl-lstack__cards">
            {STACK_CARDS.map((card, i) => (
              <article
                key={card.num}
                ref={(el) => {
                  stackCardsRef.current[i] = el
                }}
                className={`mbl-lstack__card${i === STACK_CARDS.length - 1 ? ' mbl-lstack__card--last' : ''}`}
                style={{ '--i': i, '--card-accent': card.accent }}
              >
                <div
                  ref={(el) => {
                    stackDimsRef.current[i] = el
                  }}
                  className="mbl-lstack__dim"
                  aria-hidden="true"
                />

                <div className="mbl-lstack__left">
                  <div>
                    <span className="mbl-lstack__num">{card.num}</span>
                    <h3 className="mbl-lstack__card-title">{card.title}</h3>
                    <p className="mbl-lstack__card-desc">{card.desc}</p>
                  </div>
                  <ul className="mbl-lstack__list">
                    {card.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div className="mbl-lstack__right">{card.preview}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECCIÓN 5 · RUEDA / ARCO CIRCULAR GIRATORIO CON EL SCROLL */}
      <section id="planes" ref={dialRef} className="mbl-ldial">
        <div className="mbl-ldial__pin">
          <div className="mbl-ldial__head">
            <span className="mbl-leyebrow mbl-leyebrow--light">● Planes y arranque</span>
            <h2 className="mbl-ldial__title">Empieza gratis hoy. Escala cuando quieras.</h2>
          </div>

          <div ref={dialStageRef} className="mbl-ldial__stage">
            <div className="mbl-ldial__ring" aria-hidden="true">
              <svg viewBox="0 0 1800 1800" fill="none">
                <defs>
                  <linearGradient id="mblDialLit" x1="25%" y1="0%" x2="75%" y2="0%">
                    <stop offset="0%" stopColor="#15b881" stopOpacity="0" />
                    <stop offset="50%" stopColor="#15b881" stopOpacity="1" />
                    <stop offset="100%" stopColor="#15b881" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle
                  ref={dialRingTicksRef}
                  cx="900"
                  cy="900"
                  r="888"
                  stroke="rgba(11, 13, 9, 0.24)"
                  strokeWidth="18"
                  strokeDasharray="1.5 10.5"
                />
                <circle
                  cx="900"
                  cy="900"
                  r="888"
                  stroke="url(#mblDialLit)"
                  strokeWidth="22"
                  strokeDasharray="3 9"
                />
              </svg>
            </div>

            <div className="mbl-ldial__wheel">
              {DIAL_CARDS.map((card, i) => (
                <article
                  key={card.num}
                  className="mbl-ldial__card"
                  style={{ '--i': i, '--dial-color': card.color, '--dial-badge-ink': card.badgeInk }}
                >
                  <div className="mbl-ldial__card-top">
                    <span className="mbl-ldial__bignum">{card.num}</span>
                    <span className="mbl-ldial__tag">{card.tag}</span>
                    <span className="mbl-ldial__badge">{card.badge}</span>
                  </div>
                  <div className="mbl-ldial__card-body">
                    <h3 className="mbl-ldial__card-title">{card.title}</h3>
                    <ul className="mbl-ldial__list">
                      {card.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="mbl-ldial__cta"
                      onClick={() => handleDialAction(card.action)}
                    >
                      {card.cta}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CIERRE FINAL & LEGALES · GRILLA GEOMÉTRICA CON SWAP */}
      <footer id="legal" className="mbl-llegal">
        <div className="mbl-lcontainer">
          <div className="mbl-llegal__top">
            <span className="mbl-leyebrow mbl-leyebrow--dark">● Transparencia y acceso</span>
            <h2 className="mbl-llegal__headline">Todo claro, seguro y listo para tu negocio.</h2>
          </div>

          <div className="mbl-llegal__layout">
            <aside className="mbl-llegal__aside">
              <span className="mbl-llegal__pill">MY BALANCE · LEGAL & ACCESO</span>
              <p className="mbl-llegal__sub">
                Políticas, seguridad y acceso directo en un solo lugar.
              </p>
              <button
                type="button"
                className="mbl-llegal__cta"
                onClick={() => onAuthTransition('register')}
              >
                Crear cuenta gratis ↗
              </button>
              <div className="mbl-llegal__copy">
                © {new Date().getFullYear()} My Balance · Finanzas y Negocios.<br />
                Todos los derechos reservados.
              </div>
            </aside>

            <div className="mbl-llegal__grid">
              {LEGAL_TILES.map((tile, i) => (
                <button
                  key={tile.id}
                  ref={(el) => {
                    legalTilesRef.current[i] = el
                  }}
                  type="button"
                  className="mbl-llegal__tile"
                  style={{ '--tile-bg': tile.bg, '--tile-ink': tile.ink }}
                  onClick={() => handleTileClick(tile.id)}
                >
                  <span className="mbl-llegal__tile-title">{tile.title}</span>
                  <div className="mbl-llegal__swap">
                    <div className="mbl-llegal__icon" style={{ color: tile.geoColor }}>{tile.geo}</div>
                    <div className="mbl-llegal__desc">{tile.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
