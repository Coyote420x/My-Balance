import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, useState } from 'react'
import barsImage from '../../Imagenes/Barras.png'
import boxImage from '../../Imagenes/Caja.png'
import arrowImage from '../../Imagenes/Flecha.png'
import coinImage from '../../Imagenes/Moneda.png'
import percentImage from '../../Imagenes/Porciento.png'
import { formatCOP } from '../lib/storage'
import Particles from './Particles'
import './LandingLoopsiiSections.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

function FloatingDecor({ src, className, opacity = 0.72 }) {
  const ref = useRef(null)

  useEffect(() => {
    const radius = 135
    const onMove = (e) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const dx = e.clientX - (rect.left + rect.width / 2)
      const dy = e.clientY - (rect.top + rect.height / 2)
      const dist = Math.hypot(dx, dy)
      const strength = dist < radius ? (1 - dist / radius) ** 2 : 0
      if (!strength || dist < 1) {
        el.style.setProperty('--repel-x', '0px')
        el.style.setProperty('--repel-y', '0px')
        return
      }
      el.style.setProperty('--repel-x', `${(-dx / dist) * 32 * strength}px`)
      el.style.setProperty('--repel-y', `${(-dy / dist) * 32 * strength}px`)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <div ref={ref} className={`mbl-closing-icon ${className}`} style={{ opacity }}>
      <div className="mbl-closing-icon-float">
        <img className="mbl-closing-icon-image" src={src} alt="" />
      </div>
    </div>
  )
}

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
          <span>Reparto en tus 3 cajas</span>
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
          <small>Materiales</small>
          <strong style={{ color: '#15b881' }}>{formatCOP(cur.inv)}</strong>
          <div className="mbl-mini-bar"><i style={{ width: `${Math.round((cur.inv / cur.price) * 100)}%`, background: '#15b881' }} /></div>
        </div>
        <div className="mbl-mini-box">
          <small>Tu trabajo</small>
          <strong style={{ color: '#d97706' }}>{formatCOP(cur.labor)}</strong>
          <div className="mbl-mini-bar"><i style={{ width: `${Math.round((cur.labor / cur.price) * 100)}%`, background: '#f59e0b' }} /></div>
        </div>
        <div className="mbl-mini-box">
          <small>Ganancia</small>
          <strong style={{ color: '#047857' }}>{formatCOP(cur.profit)}</strong>
          <div className="mbl-mini-bar"><i style={{ width: `${Math.round((cur.profit / cur.price) * 100)}%`, background: '#059669' }} /></div>
        </div>
      </div>

      <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 12, background: '#f8fbf9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700, border: '1px solid #e4eee8' }}>
        <span style={{ color: '#475569' }}>Recibos listos para enviar</span>
        <span style={{ color: '#059669' }}>Imagen y Excel ✓</span>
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
          <span>Forma de trabajar</span>
          <span style={{ color: '#0d7a56' }}>{mode === 'create' ? 'Fabricación' : 'Reventa'}</span>
        </div>
        <div className="mbl-mini-pills">
          <button type="button" className={`mbl-mini-pill ${mode === 'create' ? 'is-on' : ''}`} onClick={() => setMode('create')}>
            Hago mis productos
          </button>
          <button type="button" className={`mbl-mini-pill ${mode === 'resell' ? 'is-on' : ''}`} onClick={() => setMode('resell')}>
            Compro y vendo
          </button>
        </div>
      </div>

      <div style={{ background: '#f8fbf9', borderRadius: 16, padding: 16, border: '1px solid #e4eee8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 15 }}>{mode === 'create' ? 'Bolso Aurora tejido' : 'Tenis Urban Pro'}</strong>
          <span style={{ fontSize: 11, fontWeight: 800, padding: '4px 9px', borderRadius: 999, background: '#e6fff5', color: '#0d7a56' }}>
            {mode === 'create' ? '2 horas' : 'Por mayor'}
          </span>
        </div>
        <div style={{ marginTop: 12, display: 'grid', gap: 8, fontSize: 12.5, color: '#334155', fontWeight: 600 }}>
          {mode === 'create' ? (
            <>
              <div>• Materiales: 2 m Hilo + 1 Broche + 1 Correa</div>
              <div>• Descuenta tus materiales solos al agendar</div>
              <div style={{ color: '#d97706' }}>• Te avisa cuando te quede menos del 30%</div>
            </>
          ) : (
            <>
              <div>• Precio: $ 180.000 · Costo: $ 110.000</div>
              <div>• Desde 6 unidades aplica precio al por mayor</div>
              <div style={{ color: '#059669' }}>• Control claro de cuántas unidades te quedan</div>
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
        <span>Agenda de entregas</span>
        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 11 }}>
          Salta festivos solos
        </span>
      </div>

      <div className="mbl-mini-gantt">
        {[
          { title: 'Sara · Bolso Aurora', tag: 'Urgente', left: '6%', width: '42%', color: '#15b881' },
          { title: 'Valentina · Strap Luna', tag: 'En turno', left: '34%', width: '36%', color: '#0ea5e9' },
          { title: 'Lucía · Pedido x3', tag: 'Siguiente', left: '58%', width: '36%', color: '#f59e0b' },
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
        <span>Lun</span><span>Mar</span><span style={{ color: '#11223b' }}>Mié · Hoy</span><span>Jue</span><span>Vie</span>
      </div>
    </div>
  )
}

function MiniCatalogPreview() {
  const [flipped, setFlipped] = useState(false)
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Catálogo con código QR</span>
        <button type="button" className="mbl-mini-pill" onClick={() => setFlipped((f) => !f)}>
          {flipped ? 'Ver foto' : 'Girar tarjeta ↻'}
        </button>
      </div>

      <div className="mbl-mini-flip-wrap" onClick={() => setFlipped((f) => !f)}>
        <div className={`mbl-mini-flip ${flipped ? 'is-flipped' : ''}`}>
          <div className="mbl-mini-flip-face mbl-mini-flip-face--front">
            <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', fontSize: 11, fontWeight: 800 }}>
              OFERTA
            </span>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>Bolso Circular</div>
              <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>Toca la tarjeta para ver el precio</div>
            </div>
          </div>
          <div className="mbl-mini-flip-face mbl-mini-flip-face--back">
            <div style={{ fontSize: 11, fontWeight: 800, color: '#34d399', textTransform: 'uppercase' }}>Tu catálogo</div>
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
        <span>Acceso protegido y temas</span>
        <span style={{ color: '#059669' }}>Guardado</span>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ background: '#f8fbf9', borderRadius: 14, padding: 14, border: '1px solid #e4eee8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <strong style={{ fontSize: 13.5, display: 'block' }}>Clave de 4 números o huella</strong>
            <small style={{ color: '#64748b', fontSize: 11.5 }}>Se bloquea sola si dejas de usarla</small>
          </div>
          <span style={{ width: 32, height: 32, borderRadius: 10, background: accent, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 900 }}>✓</span>
        </div>

        <div style={{ background: '#f8fbf9', borderRadius: 14, padding: 14, border: '1px solid #e4eee8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <strong style={{ fontSize: 13.5, display: 'block' }}>Funciona sin internet</strong>
            <small style={{ color: '#64748b', fontSize: 11.5 }}>Cuando vuelve la señal, todo se guarda</small>
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#059669' }}>Al día</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>Elige tu color:</span>
        <div style={{ display: 'flex', gap: 8 }}>
          {swatches.map((col) => (
            <button
              key={col}
              type="button"
              aria-label={`Color ${col}`}
              onClick={() => setAccent(col)}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: col,
                border: accent === col ? '2.5px solid #11223b' : '2px solid #ffffff',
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
    title: 'Sabes qué plata es tuya y cuál es del negocio',
    desc: 'Cada vez que vendes, la app separa lo de materiales, tu mano de obra y tu ganancia real para que nunca te confundas.',
    accent: 'linear-gradient(145deg, #0d7a56 0%, #15b881 100%)',
    bullets: [
      'Lleva separado lo de Transferencia y Efectivo',
      'Crea comprobantes de pago con los colores de tu marca',
      'Descarga tu balance en imagen o archivo para Excel',
      'Anota abonos y mira al instante cuánto falta por cobrar',
    ],
    preview: <MiniBoxesPreview />,
  },
  {
    num: '02 / 05',
    title: 'Sirve si fabricas o si compras para revender',
    desc: 'Usa el modo que mejor se acomode a tu negocio y cámbialo en cualquier momento sin perder tus datos.',
    accent: 'linear-gradient(145deg, #11223b 0%, #15805d 100%)',
    bullets: [
      'Guarda los materiales y el tiempo que toma hacer cada producto',
      'Recibe un aviso antes de quedarte sin materiales',
      'Controla tus unidades y ganancias si compras para revender',
      'Activa precios al por mayor y descuentos automáticos',
    ],
    preview: <MiniModesPreview />,
  },
  {
    num: '03 / 05',
    title: 'Calcula cuándo entregas sin quedar mal',
    desc: 'Organiza tus pedidos según tu horario de trabajo y salta automáticamente tus días libres y festivos.',
    accent: 'linear-gradient(145deg, #0f172a 0%, #0d9488 100%)',
    bullets: [
      'Mira tus pedidos en lista o en línea de tiempo',
      'Marca pedidos urgentes y mueve fechas fácilmente',
      'Calendario con festivos de tu país y notas por día',
      'Calcula precios rápidos antes de confirmar un pedido',
    ],
    preview: <MiniGanttPreview />,
  },
  {
    num: '04 / 05',
    title: 'Tu catálogo con código QR para vender por WhatsApp',
    desc: 'Tus clientes escanean tu código QR desde el celular, ven tus productos con foto y precio y te escriben directo.',
    accent: 'linear-gradient(145deg, #064e3b 0%, #15b881 100%)',
    bullets: [
      'Código QR y enlace propio listos para compartir',
      'Tarjetas que giran para ver precio, oferta y botón de WhatsApp',
      'Descarga tu catálogo completo en PDF cuando lo necesites',
      'Oculta productos agotados en un solo toque',
    ],
    preview: <MiniCatalogPreview />,
  },
  {
    num: '05 / 05',
    title: 'Funciona sin internet y protege tu cuenta',
    desc: 'Sigue trabajando aunque no tengas señal y mantén tus cuentas seguras en tu celular o computador.',
    accent: 'linear-gradient(145deg, #0b0d09 0%, #11223b 100%)',
    bullets: [
      'Registra ventas sin internet; todo se guarda al reconectar',
      'Protege tu entrada con clave de 4 números o tu huella',
      'Guarda copias de seguridad en tu teléfono cuando quieras',
      'Cambia los colores de la app con temas claros, oscuros y degradados',
    ],
    preview: <MiniSecurityPreview />,
  },
]

const DIAL_CARDS = [
  {
    num: '01',
    color: 'linear-gradient(145deg, #11223b 0%, #1d4d6b 100%)',
    ringColor: '#1d4d6b',
    title: 'Prueba gratuita de 15 días',
    bullets: [
      'Empieza sin pagar durante 15 días completos.',
      'Incluye pedidos, inventario, 3 cajas y comprobantes.',
      'Clave de acceso, huella, 13 temas y respaldo en la nube.',
    ],
    cta: 'Empezar prueba gratis →',
    action: 'register',
  },
  {
    num: '02',
    color: 'linear-gradient(145deg, #065f46 0%, #15b881 100%)',
    ringColor: '#15b881',
    title: 'Plan Pro por 30 días',
    bullets: [
      'Incluye todo lo de la prueba gratuita.',
      'Catálogo con código QR, enlace web y descarga en PDF.',
      'Exportar balance a imagen y Excel, precios al por mayor y temas exclusivos.',
    ],
    cta: 'Crear cuenta y probar Pro →',
    action: 'register',
  },
  {
    num: '03',
    color: 'linear-gradient(145deg, #0f172a 0%, #0d9488 100%)',
    ringColor: '#0d9488',
    title: 'Instálala en 10 segundos',
    bullets: [
      'En Android: abre Chrome, toca el menú (⋮) y elige Instalar.',
      'En iPhone: abre Safari, toca Compartir y Agregar a inicio.',
      'En computador: instálala en un clic desde tu navegador.',
    ],
    cta: 'Instalar o abrir app →',
    action: 'install',
  },
  {
    num: '04',
    color: 'linear-gradient(145deg, #0b0d09 0%, #11223b 100%)',
    ringColor: '#11223b',
    title: 'Sin ataduras y siempre tuya',
    bullets: [
      'Abre tu cuenta en celular y computador al mismo tiempo.',
      'Descarga una copia de tus datos en cualquier momento.',
      'Cancela o cambia de plan cuando quieras sin complicaciones.',
    ],
    cta: 'Ya tengo cuenta →',
    action: 'login',
  },
]

const LEGAL_TILES = [
  {
    id: 'privacy',
    title: 'Política de Privacidad',
    desc: 'Conoce qué datos guardamos para que tu cuenta funcione y cómo puedes exportarlos o borrarlos cuando quieras.',
    bg: '#cbeaf7',
    ink: '#10243e',
    geoColor: '#0d9488',
    // Escudo original con ondas concéntricas
    geo: (
      <svg viewBox="0 0 140 90" fill="none" aria-hidden="true">
        <path className="mbl-geo-pulse" d="M44 10 L76 22 V46 C76 66 61 78 44 84 C27 78 12 66 12 46 V22 Z" fill="currentColor" />
        <path d="M44 24 L64 31 V46 C64 58 55 66 44 70 C33 66 24 58 24 46 V31 Z" fill="#cbeaf7" opacity="0.45" />
        <circle cx="96" cy="48" r="14" stroke="#10243e" strokeWidth="6" />
        <circle cx="122" cy="48" r="7" fill="#10243e" />
      </svg>
    ),
  },
  {
    id: 'terms',
    title: 'Términos de Uso',
    desc: 'Reglas claras sobre la prueba de 15 días, el Plan Pro de 30 días y el cuidado de tus copias de respaldo.',
    bg: '#152c46',
    ink: '#f8fafc',
    geoColor: '#5eead4',
    // Balanza original de My Balance en equilibrio suave
    geo: (
      <svg viewBox="0 0 140 90" fill="none" aria-hidden="true">
        <rect x="56" y="24" width="8" height="54" rx="4" fill="#f8fafc" opacity="0.9" />
        <rect x="34" y="74" width="52" height="8" rx="4" fill="#f8fafc" opacity="0.9" />
        <g className="mbl-geo-balance">
          <rect x="18" y="22" width="84" height="8" rx="4" fill="currentColor" />
          <circle cx="24" cy="46" r="14" fill="currentColor" />
          <circle cx="96" cy="46" r="14" fill="#f8fafc" />
        </g>
      </svg>
    ),
  },
  {
    id: 'security',
    title: 'Seguridad de tu Cuenta',
    desc: 'Tu clave de 4 números y tu acceso sin internet se guardan protegidos y la app se bloquea sola si la dejas abierta.',
    bg: '#10966c',
    ink: '#f8fafc',
    geoColor: '#0b2239',
    // Candado geométrico original
    geo: (
      <svg viewBox="0 0 140 90" fill="none" aria-hidden="true">
        <path d="M26 42 V28 C26 16 35 8 47 8 C59 8 68 16 68 28 V42" stroke="#f8fafc" strokeWidth="9" strokeLinecap="round" />
        <rect x="14" y="38" width="66" height="46" rx="14" fill="currentColor" />
        <circle className="mbl-geo-pulse" cx="47" cy="61" r="8" fill="#5eead4" />
        <rect x="94" y="54" width="32" height="10" rx="5" fill="#f8fafc" opacity="0.65" />
        <rect x="94" y="70" width="20" height="10" rx="5" fill="#f8fafc" opacity="0.9" />
      </svg>
    ),
  },
  {
    id: 'register',
    title: 'Crear Cuenta Gratis',
    desc: 'Activa tus 15 días de prueba en menos de un minuto y empieza a ordenar tu dinero hoy mismo.',
    bg: '#f4d8a8',
    ink: '#1a2433',
    geoColor: '#0f766e',
    // 3 cajas/barras ascendentes originales
    geo: (
      <svg viewBox="0 0 140 90" fill="none" aria-hidden="true">
        <rect className="mbl-geo-bar" x="14" y="48" width="26" height="36" rx="8" fill="#1a2433" style={{ animationDelay: '0s' }} />
        <rect className="mbl-geo-bar" x="50" y="30" width="26" height="54" rx="8" fill="currentColor" style={{ animationDelay: '0.35s' }} />
        <rect className="mbl-geo-bar" x="86" y="12" width="26" height="72" rx="8" fill="#10966c" style={{ animationDelay: '0.7s' }} />
      </svg>
    ),
  },
  {
    id: 'login',
    title: 'Iniciar Sesión',
    desc: 'Entra con tu correo, usuario, teléfono o Google desde el celular o el computador.',
    bg: '#b9e3cf',
    ink: '#0f2933',
    geoColor: '#155e75',
    // Portal orbital original con flecha de acceso
    geo: (
      <svg viewBox="0 0 140 90" fill="none" aria-hidden="true">
        <circle cx="48" cy="48" r="32" stroke="currentColor" strokeWidth="8" opacity="0.32" />
        <circle className="mbl-geo-pulse" cx="48" cy="48" r="18" fill="currentColor" />
        <path d="M78 48 H122 M106 32 L122 48 L106 64" stroke="#0f2933" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'contact',
    title: 'Ayuda y Contacto',
    desc: 'Si tienes dudas o quieres contarnos una idea, escríbenos a mybalanceservices@gmail.com.',
    bg: '#f5bfa8',
    ink: '#1a2232',
    geoColor: '#115e59',
    // Burbujas conectadas originales
    geo: (
      <svg viewBox="0 0 140 90" fill="none" aria-hidden="true">
        <rect x="12" y="14" width="76" height="40" rx="20" fill="#1a2232" />
        <circle cx="34" cy="34" r="5" fill="#f5bfa8" />
        <circle cx="50" cy="34" r="5" fill="#f5bfa8" />
        <circle cx="66" cy="34" r="5" fill="#f5bfa8" />
        <rect className="mbl-geo-pulse" x="56" y="48" width="70" height="32" rx="16" fill="currentColor" />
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

      // 1. Sección 4: Tarjetas apiladas 3D
      const cards = stackCardsRef.current.filter(Boolean)
      const dims = stackDimsRef.current
      cards.forEach((card, i) => {
        if (i >= cards.length - 1) return
        const nextCard = cards[i + 1]
        const remaining = cards.length - 1 - i
        const targetScale = Math.max(0.82, 1 - remaining * 0.042)
        const targetDim = Math.min(0.28, remaining * 0.07)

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

      // 2. Sección 5: Rueda circular grande + un solo anillo que cambia al color de la tarjeta activa
      const dialEl = dialRef.current
      const stageEl = dialStageRef.current
      if (dialEl && stageEl) {
        const isSmall = window.innerWidth <= 600
        const stepDeg = isSmall ? 42 : 34
        const maxRot = -(DIAL_CARDS.length - 1) * stepDeg
        const ringColorInterp = gsap.utils.interpolate(DIAL_CARDS.map((c) => c.ringColor))

        ScrollTrigger.create({
          trigger: dialEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const rot = self.progress * maxRot
            stageEl.style.setProperty('--dial-wheel', rot.toFixed(3))
            if (dialRingTicksRef.current) {
              dialRingTicksRef.current.style.strokeDashoffset = `${(-rot * 20.8).toFixed(2)}px`
              dialRingTicksRef.current.style.stroke = ringColorInterp(self.progress)
            }
          },
        })
      }

      // 3. Sección Final: Entrada 3D exacta por filas sin estancarse (clearProps: 'transform')
      const tiles = legalTilesRef.current.filter(Boolean)
      const rowSize = window.innerWidth <= 760 ? 1 : 2
      for (let i = 0; i < tiles.length; i += rowSize) {
        const row = tiles.slice(i, i + rowSize)
        gsap.fromTo(
          row,
          { z: -420, rotationX: -60, opacity: 0 },
          {
            z: 0,
            rotationX: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: row[0],
              start: 'top 95%',
              toggleActions: 'play none none reverse',
            },
          }
        )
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
      {/* SECCIÓN 4 · HERRAMIENTAS (Tarjetas Apiladas 3D sobre Azul Marino con partículas y decoraciones) */}
      <section id="funciones" className="mbl-lstack">
        <div className="mbl-lstack__particles" aria-hidden="true">
          <Particles
            particleColors={['#6ee7b7', '#15b881', '#ffffff']}
            particleCount={220}
            particleSpread={10}
            speed={0.12}
            particleBaseSize={100}
            glow={0.55}
            twinkle={0.35}
            moveParticlesOnHover
            hoverEffect="parallax"
          />
        </div>

        <div className="mbl-lstack__decor" aria-hidden="true">
          <FloatingDecor className="mbl-closing-icon--percent" src={percentImage} opacity={0.55} />
          <FloatingDecor className="mbl-closing-icon--bars" src={barsImage} opacity={0.5} />
          <FloatingDecor className="mbl-closing-icon--arrow" src={arrowImage} opacity={0.55} />
          <FloatingDecor className="mbl-closing-icon--coin" src={coinImage} opacity={0.5} />
          <FloatingDecor className="mbl-closing-icon--box" src={boxImage} opacity={0.48} />
        </div>

        <div className="mbl-lcontainer">
          <div className="mbl-lstack__head">
            <div className="mbl-lkicker mbl-lkicker--light">● Herramientas del día a día</div>
            <h2 className="mbl-lstack__title">Todo lo que necesitas para trabajar con orden.</h2>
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

      {/* SECCIÓN 5 · PLANES (Rueda Circular Grande + Un Solo Anillo con Color Dinámico) */}
      <section id="planes" ref={dialRef} className="mbl-ldial">
        <div className="mbl-ldial__pin">
          <div className="mbl-ldial__head">
            <div className="mbl-lkicker mbl-lkicker--navy">● Planes claros</div>
            <h2 className="mbl-ldial__title">Empieza gratis hoy. Crece a tu ritmo.</h2>
          </div>

          <div ref={dialStageRef} className="mbl-ldial__stage">
            <div className="mbl-ldial__ring" aria-hidden="true">
              <svg viewBox="0 0 2400 2400" fill="none">
                <circle
                  ref={dialRingTicksRef}
                  cx="1200"
                  cy="1200"
                  r="1186"
                  stroke={DIAL_CARDS[0].ringColor}
                  strokeWidth="22"
                  strokeDasharray="2 12"
                />
              </svg>
            </div>

            <div className="mbl-ldial__wheel">
              {DIAL_CARDS.map((card, i) => (
                <article
                  key={card.num}
                  className="mbl-ldial__card"
                  style={{ '--i': i, '--dial-color': card.color }}
                >
                  <div className="mbl-ldial__card-top">
                    <span className="mbl-ldial__bignum">{card.num}</span>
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

      {/* CIERRE FINAL · CONFIANZA, POLÍTICAS Y ACCESO (Menta Luminoso + Ilustraciones Originales) */}
      <footer id="legal" className="mbl-llegal">
        <div className="mbl-llegal__inner">
          <div className="mbl-llegal__top">
            <div className="mbl-lkicker mbl-lkicker--navy">● Confianza y acceso</div>
            <h2 className="mbl-llegal__headline">Todo claro, seguro y listo para tu negocio.</h2>
          </div>

          <div className="mbl-llegal__layout">
            <aside className="mbl-llegal__aside">
              <p className="mbl-llegal__sub">
                Políticas, seguridad y acceso rápido en un solo lugar.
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
                  <div className="mbl-llegal__tile-head">
                    <span className="mbl-llegal__tile-title">{tile.title}</span>
                    <div className="mbl-llegal__desc-mask">
                      <div className="mbl-llegal__desc">{tile.desc}</div>
                    </div>
                  </div>
                  <div className="mbl-llegal__icon" style={{ color: tile.geoColor }}>
                    {tile.geo}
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
