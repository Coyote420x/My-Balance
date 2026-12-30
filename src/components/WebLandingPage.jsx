import { useGSAP } from '@gsap/react'
import { animate, stagger } from 'animejs'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLenis } from 'lenis/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import androidLogo from '../../Imagenes/Android.png'
import appleLogo from '../../Imagenes/Apple.png'
import barsImage from '../../Imagenes/Barras.png'
import boxImage from '../../Imagenes/Caja.png'
import cursorImg from '../../Imagenes/Cursor.png'
import arrowImage from '../../Imagenes/Flecha.png'
import logoNoBg from '../../Imagenes/Logo sin fondo.png'
import mascotImg from '../../Imagenes/Mascota con moneda.png'
import coinImage from '../../Imagenes/Moneda.png'
import percentImage from '../../Imagenes/Porciento.png'
import robotBodyImg from '../../Imagenes/Resto del cuerpo del robot.png'
import windowsLogo from '../../Imagenes/wINDOWS.png'
import robotHead1 from '../assets/robot-head-1.png'
import robotHead2 from '../assets/robot-head-2.png'
import robotHead3 from '../assets/robot-head-3.png'
import { formatCOP } from '../lib/storage'
import BorderGlow from './BorderGlow'
import CircularGallery from './CircularGallery'
import CircularText from './CircularText'
import GhostFibers from './GhostFibers'
import LandingProductPreview from './LandingProductPreview'
import BlurText from './BlurText'
import MBLogoAnimated from './MBLogoAnimated'
import Particles from './Particles'
import PixelCard from './PixelCard'
import SpecularButton from './SpecularButton'
import './WebLandingPage.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const MARQUEE_CYCLES = 20
const MARQUEE_PLATFORMS = [androidLogo, appleLogo, windowsLogo]
const MARQUEE_SEQUENCE = Array.from({ length: MARQUEE_CYCLES * MARQUEE_PLATFORMS.length }, (_, index) => ({
  logo: MARQUEE_PLATFORMS[index % MARQUEE_PLATFORMS.length],
  separator: index % 2 === 0 ? coinImage : boxImage,
}))

const PREVIEW_COPY = [
  {
    left: ['Mira en un solo tablero cuánto tienes disponible, qué estás produciendo y qué te falta cobrar.', 'Organiza cada pedido con fechas, insumos, cobros y estado de entrega en un mismo lugar.'],
    right: ['Consulta el calendario y el rendimiento para entender cómo se mueve tu negocio.', 'Separa inversión, mano de obra y ganancia para no confundir la plata del negocio.'],
  },
  {
    left: ['Revisa tus pedidos entregados y conserva un historial claro de cada cliente, producto y valor cobrado.', 'Sigue el balance de tu negocio desde una lista sencilla, con entregas y fechas visibles.'],
    right: ['Consulta rápidamente qué trabajos ya terminaste y cuáles valores entraron a tu negocio.', 'Ten una referencia ordenada para responder a tus clientes y preparar tus próximos pedidos.'],
  },
  {
    left: ['Registra ingresos, egresos y abonos desde una sola pantalla, con el concepto y el medio de pago.', 'Separa cada movimiento en la caja correcta para saber qué dinero puedes usar.'],
    right: ['Consulta tu historial financiero y encuentra cada movimiento sin perderte entre apuntes.', 'Entiende cuánto tienes invertido, cuánto corresponde a tu trabajo y qué utilidad estás generando.'],
  },
  {
    left: ['Conoce en segundos cuánto material tienes disponible y qué insumo debes reponer primero.', 'Usa niveles de stock para anticiparte a los faltantes antes de aceptar un pedido.'],
    right: ['Mantén tus materiales organizados con cantidades actuales y niveles suficientes visibles.', 'Trabaja con más tranquilidad porque sabes qué tienes disponible para producir.'],
  },
  {
    left: ['Registra cada producto con su precio, inversión, mano de obra y ganancia real.', 'Guarda una receta breve de insumos para repetir tus productos con más orden.'],
    right: ['Compara tus productos y detecta cuáles dejan mejor margen para tu negocio.', 'Ten tu catálogo listo para cotizar y tomar decisiones sin hacer cuentas aparte.'],
  },
]

const COMMON_PROBLEMS = [
  {
    number: '01',
    title: 'No sabes cuánto ganas realmente',
    description: 'Cuando mezclas insumos, trabajo y cobros, el dinero entra pero no queda claro qué parte es ganancia.',
    label: 'Finanzas',
    card: (
      <div className="mbl-problem-ui mbl-problem-ui--finance">
        <div className="mbl-problem-ui__top"><span>Ganancias netas</span><b>Este mes</b></div>
        <strong className="mbl-problem-ui__total">$ 1.480.000</strong>
        <div className="mbl-problem-ui__trend">+18% frente al mes anterior</div>
        <div className="mbl-problem-ui__bars"><i style={{ height: '38%' }} /><i style={{ height: '58%' }} /><i style={{ height: '46%' }} /><i style={{ height: '78%' }} /><i style={{ height: '66%' }} /><i style={{ height: '92%' }} /></div>
        <div className="mbl-problem-ui__split"><span><b>Inversión</b>$ 420.500</span><span><b>Mano de obra</b>$ 185.000</span><span><b>Utilidad</b>$ 874.500</span></div>
      </div>
    ),
  },
  {
    number: '02',
    title: 'Prometes entregas sin un plan',
    description: 'Sin fechas, tareas e insumos visibles, cada pedido depende de la memoria y terminas corriendo para cumplir.',
    label: 'Producción',
    card: <ScheduleDemo />,
  },
  {
    number: '03',
    title: 'Te quedas sin materiales a mitad del pedido',
    description: 'Cuando no sabes qué tienes disponible, aceptas trabajos que luego no puedes terminar a tiempo.',
    label: 'Inventario',
    card: <StockDemo />,
  },
]

const TRADES_STICKERS = [
  { label: 'Bisutería', tilt: '-4deg' },
  { label: 'Repostería', tilt: '3deg' },
  { label: 'Crochet y Tejidos', tilt: '-2deg' },
  { label: 'Ropa y Moda', tilt: '4deg' },
  { label: 'Velas Artesanales', tilt: '-3deg' },
  { label: 'Papelería Creativa', tilt: '2deg' },
  { label: 'Accesorios', tilt: '-4deg' },
  { label: 'Comida Casera', tilt: '3deg' },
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
    q: '¿Puedo empezar gratis?',
    a: 'Sí. Tienes una Prueba gratuita de 15 días con pedidos, inventario, las 3 cajas financieras, abonos, cotización rápida, comprobantes HD, 13 temas básicos, bloqueo por PIN o huella y sincronización en la nube.',
  },
  {
    q: '¿Funciona si me quedo sin internet?',
    a: 'Sí. Puedes crear tu cuenta, registrar pedidos, abonos e inventario sin conexión; cuando vuelvas a tener internet, tus datos se sincronizan automáticamente con la nube.',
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

function ClosingDecorIcon({ src, className, delay = 0, rotate = 0, opacity = 0.8 }) {
  const iconRef = useRef(null)

  useEffect(() => {
    const radius = 130
    const onPointerMove = (event) => {
      const node = iconRef.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      const dx = event.clientX - (rect.left + rect.width / 2)
      const dy = event.clientY - (rect.top + rect.height / 2)
      const distance = Math.hypot(dx, dy)
      const intensity = distance < radius ? (1 - distance / radius) ** 2 : 0
      if (!intensity || distance < 1) {
        node.style.setProperty('--repel-x', '0px')
        node.style.setProperty('--repel-y', '0px')
        return
      }
      node.style.setProperty('--repel-x', `${(-dx / distance) * 34 * intensity}px`)
      node.style.setProperty('--repel-y', `${(-dy / distance) * 34 * intensity}px`)
    }
    const reset = () => {
      iconRef.current?.style.setProperty('--repel-x', '0px')
      iconRef.current?.style.setProperty('--repel-y', '0px')
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('blur', reset)
    }
  }, [])

  return (
    <div ref={iconRef} className={`mbl-closing-icon ${className}`}>
      <div className="mbl-closing-icon-float">
        <motion.img
          className="mbl-closing-icon-image"
          src={src}
          alt=""
          initial={{ opacity: 0, scale: 0.08, rotate }}
          whileInView={{ opacity, scale: [0.08, 1.12, 0.96, 1], rotate: 0 }}
          transition={{ duration: 0.95, delay, ease: 'easeOut' }}
          viewport={{ once: true, amount: 0.35 }}
        />
      </div>
    </div>
  )
}

function ScheduleDemo() {
  const fieldRef = useRef(null)
  const rowRefs = useRef([])
  const [targets, setTargets] = useState([])
  const [active, setActive] = useState(-1)
  const [cursorIndex, setCursorIndex] = useState(-1)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const measure = () => {
      const field = fieldRef.current
      if (!field) return
      const fieldRect = field.getBoundingClientRect()
      const rows = rowRefs.current.filter(Boolean)
      if (rows.length !== 3) return
      setTargets(rows.map((row) => {
        if (!row) return { x: 0, y: 0 }
        const rowRect = row.getBoundingClientRect()
        return {
          // La imagen se posiciona por su esquina; compensamos para que su punta caiga en el centroide de la fila.
          x: rowRect.left - fieldRect.left + rowRect.width / 2 - 4,
          y: rowRect.top - fieldRect.top + rowRect.height / 2 - 3,
        }
      }))
    }
    const initialTimer = window.setTimeout(measure, 760)
    window.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(initialTimer)
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    if (targets.length !== 3) return undefined
    let cancelled = false
    let timer
    const moveTo = (index) => {
      if (cancelled) return
      setCursorIndex(index)
      timer = window.setTimeout(() => {
        if (cancelled) return
        setActive(index)
        if (index < 2) {
          timer = window.setTimeout(() => moveTo(index + 1), 720)
        } else {
          timer = window.setTimeout(() => {
            setActive(-1)
            setCursorIndex(-1)
            setVisible(false)
            timer = window.setTimeout(() => run(0), 7000)
          }, 1000)
        }
      }, 320)
    }
    const run = (index = 0) => {
      if (cancelled) return
      if (index === 0) {
        setVisible(true)
        setActive(-1)
        setCursorIndex(-1)
        timer = window.setTimeout(() => {
          moveTo(0)
        }, 900)
        return
      }
      moveTo(index)
    }
    timer = window.setTimeout(() => run(0), 800)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [targets])

  const orders = [
    ['Bolso Aurora', 'Preparar materiales · 2 h', 'En proceso', 'is-active'],
    ['Strap Luna', 'Entrega · 4:30 p. m.', 'Programado', ''],
    ['Pedido de Valentina', 'Cobrar saldo · $ 60.000', 'Pendiente', ''],
  ]

  return (
    <div ref={fieldRef} className="mbl-problem-ui mbl-problem-ui--schedule">
      <div className="mbl-problem-ui__top"><span>Cronograma de producción</span><b>Hoy</b></div>
      {orders.map(([title, detail, status, dot], index) => (
        <motion.div
          key={title}
          ref={(node) => { rowRefs.current[index] = node }}
          className="mbl-problem-ui__order mbl-schedule-demo-order"
          animate={active === index ? { scale: 1.025, borderColor: '#21b779', boxShadow: '0 0 0 2px rgba(33, 183, 121, .22), 0 8px 18px rgba(33, 183, 121, .14)' } : { scale: 1, borderColor: '#d6e9df', boxShadow: 'none' }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <i className={dot} /><div><b>{title}</b><small>{detail}</small></div><em>{status}</em>
        </motion.div>
      ))}
      <motion.img className="mbl-demo-cursor mbl-demo-cursor--schedule" src={cursorImg} alt="" initial={false} style={{ display: visible ? 'block' : 'none' }} animate={{ opacity: 1, left: cursorIndex < 0 ? 10 : (targets[cursorIndex]?.x ?? 10), top: cursorIndex < 0 ? 10 : (targets[cursorIndex]?.y ?? 10), scale: 1 }} transition={{ duration: 0.32, ease: 'easeOut' }} />
    </div>
  )
}

function StockDemo() {
  const fieldRef = useRef(null)
  const noticeRef = useRef(null)
  const [target, setTarget] = useState(null)
  const [active, setActive] = useState(false)
  const [visible, setVisible] = useState(false)
  const [complete, setComplete] = useState(false)

  useEffect(() => {
    const measure = () => {
      const field = fieldRef.current
      const notice = noticeRef.current
      if (!field || !notice) return
      const fieldRect = field.getBoundingClientRect()
      const noticeRect = notice.getBoundingClientRect()
      setTarget({
        x: noticeRect.left - fieldRect.left + noticeRect.width / 2 + 86,
        y: noticeRect.top - fieldRect.top + noticeRect.height / 2 + 21,
      })
    }
    const frame = window.requestAnimationFrame(measure)
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (fieldRef.current && observer) observer.observe(fieldRef.current)
    window.addEventListener('resize', measure)
    return () => {
      window.cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    if (!target) return undefined
    let cancelled = false
    const timers = []
    const schedule = (callback, delay) => {
      const timer = window.setTimeout(callback, delay)
      timers.push(timer)
    }
    const run = () => {
      if (cancelled) return
      setVisible(true)
      setActive(false)
      setComplete(false)
      schedule(() => {
        if (cancelled) return
        setActive(true)
        schedule(() => {
          if (cancelled) return
          setComplete(true)
          schedule(() => {
            if (cancelled) return
            setActive(false)
            setComplete(false)
            setVisible(false)
            schedule(run, 7000)
          }, 1000)
        }, 340)
      }, 900)
    }
    schedule(run, 450)
    return () => {
      cancelled = true
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [target])

  const rows = [
    ['Hilo de algodón', '92%', 'Óptimo', ''],
    ['Broche magnético', '60%', 'Reponer', 'is-reorder'],
    ['Correa de cuero', '20%', 'Bajo', 'is-low'],
  ]
  return (
    <div ref={fieldRef} className={`mbl-problem-ui mbl-problem-ui--stock mbl-stock-demo ${complete ? 'is-stock-complete' : ''}`}>
      <div className="mbl-problem-ui__top"><span>Inventario de insumos</span><b>3 alertas</b></div>
      {rows.map(([name, width, status, tone]) => (
        <div className={`mbl-problem-ui__stock ${tone}`} key={name}>
          <div><b>{name}</b><em className="mbl-stock-status">{complete ? 'Óptimo' : status}</em></div>
          <span><i style={{ width, '--stock-width': width }} /></span>
        </div>
      ))}
      <motion.div
        ref={noticeRef}
        className="mbl-problem-ui__notice"
        animate={active && complete ? { scale: 1.025, borderColor: '#21b779', boxShadow: '0 0 0 2px rgba(33, 183, 121, .22), 0 8px 18px rgba(33, 183, 121, .14)' } : { scale: 1, borderColor: '#c6ead9', boxShadow: 'none' }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        Reponer antes de aceptar un nuevo pedido
      </motion.div>
      <motion.img className="mbl-demo-cursor mbl-demo-cursor--stock" src={cursorImg} alt="" initial={false} style={{ display: visible ? 'block' : 'none' }} animate={{ opacity: 1, left: active ? (target?.x ?? 10) : 10, top: active ? (target?.y ?? 10) : 10, scale: 1 }} transition={{ duration: 0.32, ease: 'easeOut' }} />
    </div>
  )
}

function WaveDivider({ from, to, triple = false }) {
  const edge = triple
    ? 'M0,38 C70,42 95,108 210,114 C330,120 350,48 490,48 C620,48 650,55 760,54 C900,53 930,124 1060,122 C1190,120 1210,54 1320,48 C1370,46 1400,83 1440,90'
    : 'M0,44 C360,115 1080,-18 1440,56'
  const curve = triple ? `${edge} L1440,160 L0,160 Z` : `${edge} L1440,120 L0,120 Z`
  const viewBox = triple ? '0 0 1440 160' : '0 0 1440 120'
  return (
    <div style={{ background: from, lineHeight: 0 }}>
      <svg className={`mbl-wave${triple ? ' mbl-wave--triple' : ''}`} viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true">
        <path d={curve} fill={to} />
        <path d={edge} fill="none" stroke="#0eb57d" strokeWidth="3" />
      </svg>
    </div>
  )
}

export default function WebLandingPage({ onOpenLogin, onOpenRegister }) {
  const pageRef = useRef(null)
  const simRef = useRef(null)
  const cursorRef = useRef(null)
  const ringRef = useRef(null)
  const kpiRefs = useRef([])
  const problemsRef = useRef(null)

  const [simId, setSimId] = useState('bolso')
  const [previewSection, setPreviewSection] = useState(0)
  const [activeProblem, setActiveProblem] = useState(0)
  const [showAllFeatures, setShowAllFeatures] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [legalModal, setLegalModal] = useState(null) // null | 'privacy' | 'terms'
  const [installPrompt, setInstallPrompt] = useState(null)
  const [pillIndicator, setPillIndicator] = useState({ left: 0, width: 0, opacity: 0 })
  const [activeNavHref, setActiveNavHref] = useState('')
  const [preloaderDone, setPreloaderDone] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
  const preloaderRef = useRef(null)
  const preloaderCardRef = useRef(null)
  const preloaderGroupRef = useRef(null)
  const preloaderRobotRef = useRef(null)
  const preloaderBodyRef = useRef(null)
  const preloaderSheetsRef = useRef([])
  const preloaderBarRef = useRef(null)
  const mascotStageRef = useRef(null)
  const preloaderPctRef = useRef(null)
  const [robotFrame, setRobotFrame] = useState(0)
  const [navOpen, setNavOpen] = useState(false)
  const authSheetsRef = useRef([])
  const authTransitioningRef = useRef(false)

  const handleAuthTransition = (mode) => {
    if (authTransitioningRef.current) return
    const sheets = authSheetsRef.current.filter(Boolean)
    if (!sheets.length) {
      if (mode === 'login') onOpenLogin()
      else onOpenRegister()
      return
    }
    authTransitioningRef.current = true
    gsap.set(sheets, { yPercent: -100, y: 0, display: 'block' })
    gsap.to(sheets, {
      yPercent: 0,
      duration: 0.52,
      stagger: 0.11,
      ease: 'power2.inOut',
      onComplete: () => {
        if (mode === 'login') onOpenLogin()
        else onOpenRegister()
      },
    })
  }
  const marqueeTrackRef = useRef(null)
  const scrollBoostDecayRef = useRef(0)
  const lenis = useLenis(({ velocity }) => {
    ScrollTrigger.update()
    const boost = 1 + Math.min(Math.abs(velocity || 0) * 0.22, 4.5)
    window.__mblScrollBoost = boost
    const track = marqueeTrackRef.current
    if (track) {
      track.getAnimations?.().forEach((anim) => {
        anim.playbackRate = boost
      })
    }
    window.clearTimeout(scrollBoostDecayRef.current)
    scrollBoostDecayRef.current = window.setTimeout(() => {
      window.__mblScrollBoost = 1
      marqueeTrackRef.current?.getAnimations?.().forEach((anim) => {
        anim.playbackRate = 1
      })
    }, 120)
  })

  const scrollToTarget = (target) => {
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.1 })
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' })
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' })
    }
  }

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
    const section = problemsRef.current
    if (!section) return undefined
    const onScroll = () => {
      const rect = section.getBoundingClientRect()
      const travel = Math.max(1, section.offsetHeight - window.innerHeight)
      const progress = Math.min(0.999, Math.max(0, -rect.top / travel))
      setActiveProblem(Math.min(COMMON_PROBLEMS.length - 1, Math.floor(progress * COMMON_PROBLEMS.length)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Cursor personalizado en PC (imagen Cursor.png)
  useEffect(() => {
    const cursorEl = cursorRef.current
    if (!cursorEl || window.innerWidth < 900) return undefined
    const onMove = (e) => {
      cursorEl.style.opacity = '1'
      cursorEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
    }
    const onLeave = () => {
      cursorEl.style.opacity = '0'
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  // Preloader: carga irregular (<5s) -> círculo blanco gigante se encoge hasta diminuto y desaparece -> robot rebota, guiña, aparece cuerpo con alas y sube rápido levantando 3 hojas (verde, rgb(17,34,59), negro)
  useEffect(() => {
    if (preloaderDone) return undefined
    const el = preloaderRef.current
    const card = preloaderCardRef.current
    const groupEl = preloaderGroupRef.current
    const robotEl = preloaderRobotRef.current
    const bodyEl = preloaderBodyRef.current
    const sheets = preloaderSheetsRef.current.filter(Boolean)
    const logoBox = el?.querySelector('.mbl-preloader__logo')
    const barWrap = el?.querySelector('.mbl-preloader__bar-wrap')
    const barTrack = el?.querySelector('.mbl-preloader__bar-track')
    const bar = preloaderBarRef.current
    const pctEl = preloaderPctRef.current
    if (!el || !card || !bar || !logoBox || !barTrack || !groupEl) {
      setPreloaderDone(true)
      return undefined
    }

    const robotFrames = [0, 1, 2, 1, 0]
    let frameTimer = 0
    const prog = { v: 0 }
    const updateBar = () => {
      const val = Math.round(prog.v)
      bar.style.width = `${val}%`
      if (pctEl) pctEl.textContent = `Creando experiencia · ${val}%`
    }

    const tl = gsap.timeline({
      onComplete: () => {
        window.clearInterval(frameTimer)
        setPreloaderDone(true)
      },
    })

    // Entrada suave del logo + barra que aparece como círculo y se estira desde el centro
    tl.fromTo(
      logoBox,
      { opacity: 0, scale: 0.78, y: 14 },
      { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: 'power3.out' }
    )
      .fromTo(
        barTrack,
        { width: 14, opacity: 0, scale: 0 },
        { width: 14, opacity: 1, scale: 1, duration: 0.24, ease: 'back.out(2)' },
        '-=0.25'
      )
      .to(barTrack, { width: '100%', duration: 0.45, ease: 'power3.out' })
      .fromTo(pctEl, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.28 }, '<0.1')
      // Carga regular en 3.5s
      .to(prog, { v: 100, duration: 3.5, ease: 'none', onUpdate: updateBar })
      .to([logoBox, barWrap], { opacity: 0, scale: 0.75, duration: 0.18, ease: 'power2.in' })
      // Círculo blanco gigante se encoge un poco más lento hasta diminuto y desaparece
      .to(card, {
        width: 24,
        height: 24,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.inOut',
      })
      // Robot cabeza aparece enseguida con rebote y guiña el ojo
      .fromTo(
        robotEl,
        { opacity: 0, scale: 0.25 },
        { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2.2)' }
      )
      .add(() => {
        let idx = 0
        setRobotFrame(0)
        frameTimer = window.setInterval(() => {
          idx = (idx + 1) % robotFrames.length
          setRobotFrame(robotFrames[idx])
        }, 150)
      })
      .to({}, { duration: 0.75 })
      // Cabeza y cuerpo suben como una sola pieza: conservan la misma separación durante todo el recorrido
      .add(() => window.clearInterval(frameTimer))
      .fromTo(robotEl, { y: 44 }, { y: -56, duration: 0.42, ease: 'power2.out' })
      .fromTo(
        bodyEl,
        { opacity: 0, scale: 0.15, y: 148 },
        { opacity: 1, scale: 1, y: 48, duration: 0.42, ease: 'power2.out' },
        '<'
      )
      // Ambos suben unidos como un solo bloque
      .to(groupEl, { y: '-115vh', duration: 0.78, ease: 'power2.in' }, '+=0.1')
      // Cuando el robot ya está casi saliendo por arriba, empiezan a subir las 3 hojas
      .to(
        sheets,
        {
          y: '0%',
          duration: 0.65,
          stagger: 0.13,
          ease: 'power2.inOut',
        },
        '-=0.25'
      )

    return () => {
      window.clearInterval(frameTimer)
      tl.kill()
    }
  }, [preloaderDone])

  // GSAP + ScrollTrigger: Hero timeline (tras preloader), parallax, Strikes + X SVG, PlayStack depth, KPIs count-up, reveals y pin
  useGSAP(
    () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (reduced || !preloaderDone) {
        gsap.set('.mbl-strikes-pill-bg', { scaleX: 1 })
        return
      }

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

      gsap.set('.mbl-mascot-stage', { opacity: 1, scale: 1 })
      gsap.set('.mbl-mascot-ring', {
        opacity: 0,
        scale: 0.06,
        transformOrigin: '50% 50%',
      })
      gsap.set('.mbl-mascot-img', {
        opacity: 0,
        scale: 0.08,
        y: 0,
        transformOrigin: '50% 50%',
      })
      gsap.set('.mbl-mascot-portal', { clipPath: 'circle(0% at 50% 50%)' })

      const portalSize = mascotStageRef.current?.clientWidth || 640

      const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      heroTl
        .from('.mbl-reveal-word', {
          yPercent: 115,
          skewY: 6,
          duration: 0.72,
          stagger: 0.045,
          ease: 'power4.out',
        })
        .fromTo(
          '.mbl-mascot-ring',
          { opacity: 0, scale: 0.06 },
          { opacity: 1, scale: 1, duration: 1.05, ease: 'power2.out' },
          '-=0.42'
        )
        .from('.mbl-hero-sub', { y: 18, opacity: 0, duration: 0.48 }, '-=0.32')
        .from('.mbl-hero-cta', { y: 14, opacity: 0, duration: 0.4, stagger: 0.07 }, '-=0.28')
        .fromTo(
          '.mbl-mascot-img--behind',
          { opacity: 0, scale: 0.035, y: portalSize * 0.42 },
          {
            opacity: 1,
            scale: 0.55,
            y: -portalSize * 0.08,
            duration: 1.05,
            ease: 'none',
          },
          '>-0.08'
        )
        .to('.mbl-mascot-portal', { clipPath: 'circle(42% at 50% 50%)', duration: 1.1, ease: 'power1.inOut' }, '<')
        .addLabel('portalExit')
        .set('.mbl-mascot-img--front', { scale: 0.55, y: -portalSize * 0.08 }, 'portalExit')
        .set('.mbl-mascot-img--behind', { opacity: 0 }, 'portalExit')
        .set('.mbl-mascot-img--front', { opacity: 1 }, 'portalExit')
        .to('.mbl-mascot-img--front', {
          scale: 0.74,
          y: portalSize * 0.1,
          duration: 0.38,
          ease: 'none',
        }, 'portalExit')
        .to('.mbl-mascot-img--front', {
          scale: 1,
          y: 0,
          duration: 0.52,
          ease: 'none',
        })
        .from('.mbl-hero-sticker', { y: -16, opacity: 0, duration: 0.42, stagger: 0.08 }, '-=0.15')
        .to('.mbl-num-bg', { scaleX: 1, duration: 0.52, ease: 'power3.out' }, '+=0.05')
        .to('.mbl-num-text', { color: '#0b0d09', duration: 0.28 }, '<0.12')
        .add(() => {
          gsap.to('.mbl-hero-sticker', {
            y: -14,
            duration: 1.55,
            repeat: -1,
            yoyo: true,
            stagger: 0.22,
            ease: 'sine.inOut',
          })
        })

      gsap.to('.mbl-hero-line--left', {
        x: -360,
        ease: 'none',
        scrollTrigger: {
          trigger: '.mbl-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.2,
        },
      })

      gsap.to('.mbl-hero-line--right', {
        x: 360,
        ease: 'none',
        scrollTrigger: {
          trigger: '.mbl-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.2,
        },
      })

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

      gsap.set('.mbl-strikes-pill-bg', { scaleX: 0 })
      const strikesIntro = gsap.timeline({
        scrollTrigger: {
          trigger: '.mbl-strikes-heading',
          start: 'top 78%',
          toggleActions: 'play none none reverse',
        },
      })
      strikesIntro
        .from('.mbl-strikes-word', {
          yPercent: -115,
          skewY: -6,
          opacity: 0,
          duration: 0.72,
          stagger: 0.045,
          ease: 'power4.out',
        })
        .to('.mbl-strikes-pill-bg', { scaleX: 1, duration: 0.52, ease: 'power3.out' })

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

      gsap.from('.mbl-trade-pill', {
        y: 22,
        opacity: 0,
        duration: 0.45,
        stagger: 0.04,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.mbl-trades-pile',
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
      })

      gsap.from('.mbl-business-reveal-word', {
        yPercent: 115,
        skewY: 6,
        duration: 0.72,
        stagger: 0.045,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: '#como-funciona',
          start: 'top 78%',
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

    },
      { dependencies: [preloaderDone], scope: pageRef }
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

  const robotImages = [robotHead1, robotHead2, robotHead3]

  return (
    <div ref={pageRef} className="mbl">
      {!preloaderDone && (
        <div ref={preloaderRef} className="mbl-preloader" aria-live="polite">
          <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'auto' }}>
            <Particles
              particleColors={['#ffffff', 'rgb(26, 177, 120)']}
              particleCount={180}
              particleSpread={10}
              speed={0.12}
              particleBaseSize={100}
              moveParticlesOnHover
              alphaParticles={false}
              disableRotation={false}
            />
          </div>
          <div ref={preloaderCardRef} className="mbl-preloader__card" style={{ zIndex: 1 }}>
            <div className="mbl-preloader__logo">
              <img src={logoNoBg} alt="My Balance" className="mbl-preloader__logo-img" />
            </div>
            <div className="mbl-preloader__bar-wrap">
              <div className="mbl-preloader__bar-track">
                <div ref={preloaderBarRef} className="mbl-preloader__bar-fill" />
              </div>
              <div ref={preloaderPctRef} className="mbl-preloader__label mbl-tech-badge">
                Creando experiencia · 0%
              </div>
            </div>
          </div>

          <div ref={preloaderGroupRef} className="mbl-preloader__robot-group" aria-hidden="true">
            <div ref={preloaderRobotRef} className="mbl-preloader__robot">
              <img src={robotImages[robotFrame] || robotHead1} alt="" />
            </div>

            <div ref={preloaderBodyRef} className="mbl-preloader__body">
              <img src={robotBodyImg} alt="" />
            </div>
          </div>

          {[
            'rgb(26, 177, 120)',
            'rgb(17, 34, 59)',
            '#0b0d09',
          ].map((bg, i) => (
            <div
              key={bg}
              ref={(node) => {
                preloaderSheetsRef.current[i] = node
              }}
              className="mbl-preloader__sheet"
              style={{ background: bg, zIndex: 10 + i }}
              aria-hidden="true"
            />
          ))}
        </div>
      )}
      <div ref={cursorRef} className="mbl-cursor" aria-hidden="true">
        <img src={cursorImg} alt="" style={{ width: 32, height: 32, objectFit: 'contain', display: 'block' }} />
      </div>

      {['rgb(26, 177, 120)', 'rgb(17, 34, 59)', '#0b0d09'].map((bg, i) => (
        <div
          key={`auth-sheet-${bg}`}
          ref={(node) => {
            authSheetsRef.current[i] = node
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: bg,
            zIndex: 250 + i,
            transform: 'translateY(-100%)',
            display: 'none',
            pointerEvents: 'none',
          }}
          aria-hidden="true"
        />
      ))}

      {/* CHROME FLOTANTE COLAPSABLE AL CENTRO (MY BALANCE -> EXPANDE AL HOVER CON PILLNAV + SPECULARBUTTON) */}
      <header className="mbl-chrome">
        <div className="mbl-island">
          <div className="mbl-island__side mbl-island__side--left">
            <nav
              className="mbl-pillnav"
              aria-label="Navegación principal"
              onMouseLeave={() => {
                setActiveNavHref('')
                setPillIndicator((p) => ({ ...p, opacity: 0 }))
              }}
            >
              <span
                className="mbl-pillnav__indicator"
                aria-hidden="true"
                style={{
                  width: pillIndicator.width,
                  transform: `translate3d(${pillIndicator.left}px, 0, 0)`,
                  opacity: pillIndicator.opacity,
                }}
              />
              {[
                { href: '#strikes', label: 'Problemas' },
                { href: '#como-funciona', label: 'Cómo funciona' },
                { href: '#tablero', label: '3 Cajas' },
                { href: '#catalogo', label: 'Catálogo 3D' },
                { href: '#planes', label: 'Planes' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={`mbl-pillnav__item ${activeNavHref === link.href ? 'is-active' : ''}`}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget
                    setActiveNavHref(link.href)
                    setPillIndicator({ left: el.offsetLeft, width: el.offsetWidth, opacity: 1 })
                  }}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    scrollToTarget(link.href)
                  }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <a
            href="#hero"
            className="mbl-brand"
            data-cursor="INICIO"
            onClick={(e) => {
              e.preventDefault()
              scrollToTarget('#hero')
            }}
          >
            <span className="mbl-brand-circle">
              <img src={logoNoBg} alt="My Balance" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
            </span>
          </a>

          <div className="mbl-island__side mbl-island__side--right">
            {installPrompt && (
              <button
                type="button"
                className="mbl-btn mbl-btn--sm mbl-btn--ghost-light"
                onClick={(e) => {
                  e.stopPropagation()
                  handleInstallApp()
                }}
              >
                Instalar
              </button>
            )}
            <BorderGlow
              borderRadius={999}
              backgroundColor="#27242f"
              glowColor="220 20 80"
              colors={['#ffffff', '#cbd5e1', '#94a3b8']}
              glowIntensity={0.65}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleAuthTransition('login')
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 16px',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Iniciar sesión
              </button>
            </BorderGlow>
            <BorderGlow
              borderRadius={999}
              backgroundColor="#27242f"
              glowColor="160 75 55"
              colors={['rgb(26, 177, 120)', '#a7f3d0', '#ffffff']}
              glowIntensity={0.75}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleAuthTransition('register')
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 16px',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Crear cuenta
              </button>
            </BorderGlow>
          </div>
        </div>
      </header>

      {/* 1. HERO CON MOCKUP DE LA APP */}
      <section id="hero" className="mbl-surface--dark" style={{ position: 'relative', overflow: 'hidden' }}>
        <div
          className="mbl-ghost-fibers-layer"
          style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
          aria-hidden="true"
        >
          <GhostFibers
            glowColor="#1ab178"
            layers={3}
            twist={1.2}
            threads={72}
            fiberStyle="dots"
            depthOfField={0.85}
            hoverEffect="focus"
            intro={true}
            mouseInteraction={true}
          />
        </div>
        <div className="mbl-wrap mbl-hero-grid">
          <div className="mbl-hero-copy">
            <div className="mbl-hero-icons">
              <img className="mbl-hero-sticker mbl-hero-icon" src={percentImage} alt="Porcentaje" />
              <img className="mbl-hero-sticker mbl-hero-icon" src={arrowImage} alt="Flecha ascendente" />
              <img className="mbl-hero-sticker mbl-hero-icon" src={barsImage} alt="Gráfico de barras" />
            </div>

            <h1 className="mbl-h1 mbl-hero-title">
              <span className="mbl-hero-line mbl-hero-line--left">
                {['LLEVA', 'TU', 'NEGOCIO'].map((w) => (
                  <span key={w} className="mbl-line-mask" style={{ marginRight: '0.24em' }}>
                    <span className="mbl-reveal-word">{w}</span>
                  </span>
                ))}
              </span>
              <span className="mbl-hero-line mbl-hero-line--right">
                {['POR', 'LOS'].map((w) => (
                  <span key={w} className="mbl-line-mask" style={{ marginRight: '0.24em' }}>
                    <span className="mbl-reveal-word">{w}</span>
                  </span>
                ))}
              </span>
              <span className="mbl-hero-line mbl-hero-line--left">
                <span className="mbl-line-mask">
                  <span className="mbl-reveal-word mbl-num-wrap">
                    <span className="mbl-num-bg" aria-hidden="true" />
                    <span className="mbl-num-text">NÚMEROS</span>
                  </span>
                </span>
              </span>
              <span className="mbl-hero-line mbl-hero-line--right">
                {['NO', 'A', 'OJO.'].map((w) => (
                  <span key={w} className="mbl-line-mask" style={{ marginRight: '0.24em' }}>
                    <span className="mbl-reveal-word">{w}</span>
                  </span>
                ))}
              </span>
            </h1>

            <p className="mbl-hero-sub" style={{ margin: '18px 0 0', fontSize: 'clamp(14px, 1.15vw, 17px)', lineHeight: 1.5, color: '#cbd5e1', maxWidth: 560 }}>
              Organiza pedidos, inventario y dinero en un solo lugar. Calcula lo que realmente ganas,
              controla tus entregas y cobra con claridad, incluso cuando trabajas sin internet.
            </p>

            <div className="mbl-hero-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 24 }}>
              <BorderGlow
                className="mbl-hero-cta"
                borderRadius={999}
                backgroundColor="#27242f"
                glowColor="160 75 55"
                colors={['rgb(26, 177, 120)', '#a7f3d0', '#ffffff']}
                glowIntensity={1.0}
              >
                <button
                  type="button"
                  onClick={() => handleAuthTransition('register')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    padding: '12px 24px',
                    fontSize: 'clamp(13px, 1vw, 16px)',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  CREAR CUENTA GRATIS ↗
                </button>
              </BorderGlow>
              <BorderGlow
                className="mbl-hero-cta"
                borderRadius={999}
                backgroundColor="#27242f"
                glowColor="220 20 80"
                colors={['#ffffff', '#cbd5e1', '#94a3b8']}
                glowIntensity={0.85}
              >
                <button
                  type="button"
                  onClick={() => handleAuthTransition('login')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    padding: '12px 24px',
                    fontSize: 'clamp(13px, 1vw, 16px)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    cursor: 'pointer',
                  }}
                >
                  INICIAR SESIÓN
                </button>
              </BorderGlow>
            </div>
          </div>

          {/* Mascota oficial sin fondo + Anillo hueco con degradado */}
          <div ref={mascotStageRef} className="mbl-mascot-stage">
            <div className="mbl-mascot-ring">
              <CircularText
                text="MY BALANCE • FINANZAS Y PRODUCCIÓN • MY BALANCE • FINANZAS Y PRODUCCIÓN • "
                spinDuration={18}
                hoverDuration={5}
                size={480}
                fontSize={17}
                color="#0b0d09"
                style={{ width: '100%', height: '100%' }}
              />
            </div>
            <div className="mbl-mascot-portal" aria-hidden="true">
              <img src={mascotImg} alt="" className="mbl-mascot-img mbl-mascot-img--behind" />
            </div>
            <img src={mascotImg} alt="Mascota My Balance" className="mbl-mascot-img mbl-mascot-img--front" />
          </div>
        </div>

        <div className="mbl-marquee">
          <div ref={marqueeTrackRef} className="mbl-marquee-track">
            {[0, 1].map((copy) => (
              <div className="mbl-marquee-group" key={copy} aria-hidden="true">
                {MARQUEE_SEQUENCE.map(({ logo, separator }, index) => (
                  <span className="mbl-marquee-platform-unit" key={index}>
                    <span className={`mbl-marquee-platform${logo === appleLogo ? ' mbl-marquee-platform--apple' : ''}`}>
                      <img className={logo === appleLogo ? 'mbl-marquee-platform-logo--apple' : ''} src={logo} alt="" />
                    </span>
                    <img
                      className={separator === coinImage ? 'mbl-marquee-coin' : 'mbl-marquee-box'}
                      src={separator}
                      alt=""
                    />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider from="#0b0d09" to="#e6fff5" triple />

      {/* 2. TRES PROBLEMAS COMUNES (MENTA CLARO) */}
      <section id="strikes" ref={problemsRef} className="mbl-surface--mint mbl-problems-section">
        <div className="mbl-problems-sticky">
          <div className="mbl-closing-decor mbl-problems-decor" aria-hidden="true">
            <ClosingDecorIcon className="mbl-closing-icon--percent" src={percentImage} rotate={-18} opacity={0.82} />
            <ClosingDecorIcon className="mbl-closing-icon--bars" src={barsImage} delay={0.12} rotate={16} opacity={0.76} />
            <ClosingDecorIcon className="mbl-closing-icon--arrow" src={arrowImage} delay={0.22} rotate={-12} opacity={0.82} />
            <ClosingDecorIcon className="mbl-closing-icon--coin" src={coinImage} delay={0.3} rotate={-30} opacity={0.74} />
            <ClosingDecorIcon className="mbl-closing-icon--box" src={boxImage} delay={0.4} rotate={22} opacity={0.72} />
          </div>
          <div className="mbl-wrap mbl-problems-layout">
            <div className="mbl-problems-copy">
              <div className="mbl-eyebrow">● Los 3 problemas más comunes</div>
              <h2 className="mbl-h2">Emprender se vuelve más fácil cuando dejas de trabajar a ciegas.</h2>
              <div className="mbl-problems-step"><span>{COMMON_PROBLEMS[activeProblem].number}</span><b>{COMMON_PROBLEMS[activeProblem].label}</b></div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={`problem-copy-${activeProblem}`} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 28 }} transition={{ duration: 0.18 }}>
                  <BlurText text={COMMON_PROBLEMS[activeProblem].title} effect="blur" animateBy="words" direction="top" staggerFrom="start" trigger="load" delay={70} stepDuration={0.28} blur={8} distance={22} className="mbl-problem-title" />
                  <BlurText text={COMMON_PROBLEMS[activeProblem].description} effect="blur" animateBy="words" direction="top" staggerFrom="start" trigger="load" delay={38} stepDuration={0.22} blur={7} distance={18} className="mbl-problem-description" />
                </motion.div>
              </AnimatePresence>
              <div className="mbl-problem-progress" aria-hidden="true"><span style={{ width: `${((activeProblem + 1) / COMMON_PROBLEMS.length) * 100}%` }} /></div>
            </div>
            <div className="mbl-problems-visual" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={`problem-card-${activeProblem}`} className="mbl-problem-card" initial={{ opacity: 0, x: 150, scale: 0.92, rotate: 4 }} animate={{ opacity: 1, x: 0, scale: 1, rotate: 0 }} exit={{ opacity: 0, x: 170, scale: 0.94, rotate: 5 }} transition={{ type: 'spring', stiffness: 230, damping: 15, mass: 0.72 }}>
                  {COMMON_PROBLEMS[activeProblem].card}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#e6fff5" to="#ffffff" />

      {/* 3. DEMO INTERACTIVA DE LA APP */}
      <section id="como-funciona" className="mbl-surface--white">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow mbl-business-eyebrow">
            <span className="mbl-line-mask">●</span>{' '}
            {['Así', 'se', 've', 'tu', 'negocio', 'por', 'dentro'].map((word) => (
              <span key={word} className="mbl-line-mask" style={{ marginRight: '0.24em' }}>
                <span className="mbl-business-reveal-word">{word}</span>
              </span>
            ))}
          </div>
          <h2 className="mbl-h2 mbl-business-title">
            {['Todo', 'conectado.', 'Tus', 'pedidos,', 'tu', 'tiempo', 'y', 'tu', 'plata'].map((word) => (
              <span key={word} className="mbl-line-mask" style={{ marginRight: '0.24em' }}>
                <span className="mbl-business-reveal-word">{word}</span>
              </span>
            ))}
            <span className="mbl-pill-highlight">
              {['en', 'orden'].map((word) => (
                <span key={word} className="mbl-line-mask" style={{ marginRight: '0.18em' }}>
                  <span className="mbl-business-reveal-word">{word}</span>
                </span>
              ))}
            </span>
            .
          </h2>
          <div className="mbl-product-showcase">
            <AnimatePresence mode="wait" initial={false}>
              <motion.aside key={`left-${previewSection}`} className="mbl-product-copy mbl-product-copy--left" aria-label="Beneficios de la aplicación" initial={{ opacity: 1, x: -18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -34 }} transition={{ duration: .14, ease: 'easeOut' }}>
                {PREVIEW_COPY[previewSection].left.map((text, index) => <BlurText key={text} text={text} effect="blur" animateBy="words" direction="top" staggerFrom="start" trigger="view" delay={70} stepDuration={0.38} blur={8} distance={24} className="mbl-product-copy__item" />)}
              </motion.aside>
            </AnimatePresence>

            <LandingProductPreview onSectionChange={setPreviewSection} />

            <AnimatePresence mode="wait" initial={false}>
              <motion.aside key={`right-${previewSection}`} className="mbl-product-copy mbl-product-copy--right" aria-label="Funciones y beneficios" initial={{ opacity: 1, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 34 }} transition={{ duration: .14, ease: 'easeOut' }}>
                {PREVIEW_COPY[previewSection].right.map(text => <BlurText key={text} text={text} effect="blur" animateBy="words" direction="top" staggerFrom="start" trigger="view" delay={70} stepDuration={0.38} blur={8} distance={24} className="mbl-product-copy__item" />)}
              </motion.aside>
            </AnimatePresence>
          </div>

          <div className="mbl-flow-strip mbl-reveal">
            <article><span>01</span><div><strong>Registra lo que vendes</strong><p>Productos, materiales, costos y precio en una sola ficha.</p></div></article>
            <article><span>02</span><div><strong>Organiza cada pedido</strong><p>Abonos, existencias y fechas de entrega siempre visibles.</p></div></article>
            <article><span>03</span><div><strong>Separa lo que ganaste</strong><p>Inversión, mano de obra y utilidad en cajas distintas.</p></div></article>
          </div>
        </div>
      </section>

      <WaveDivider from="#ffffff" to="#0b0d09" />

      {/* 4. TABLERO + SIMULADOR ANIME.JS (OSCURO) */}
      <section id="tablero" className="mbl-surface--dark">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow" style={{ color: '#0eb57d' }}>● Control financiero real</div>
          <h2 className="mbl-h2">5 KPIs en vivo y 3 Cajas que cuidan tu capital.</h2>

          <div ref={simRef} className="mbl-panel-box">
            <div className="mbl-kpi-row">
              {[
                { label: 'Inversión Disponible', val: '$ 420.500', color: '#15b881' },
                { label: 'Mano de Obra', val: '$ 185.000', color: '#d97706' },
                { label: 'Ganancias Netas', val: '$ 1.480.000', color: '#059669' },
                { label: 'Por Cobrar', val: '$ 98.000', color: '#dc2626' },
                { label: 'Pedidos en Cola', val: '5 Pedidos', color: '#0f172a' },
              ].map((k, idx) => (
                <div key={k.label} className="mbl-kpi-tile">
                  <div style={{ fontSize: 11.5, color: '#475569', fontWeight: 700 }}>{k.label}</div>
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
                stroke="#0eb57d"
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
                { label: 'Inversión (Capital)', val: currentSim.inv, color: '#15b881' },
                { label: 'Mano de Obra (Equipo)', val: currentSim.labor, color: '#d97706' },
                { label: 'Ganancia Neta (Utilidad)', val: currentSim.profit, color: '#059669' },
              ].map((b) => (
                <div key={b.label} className="mbl-sim-box">
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569' }}>{b.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: b.color, marginTop: 6 }}>{formatCOP(b.val)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. PLAYSTACK: 2 MODOS APILADOS (OSCURO) */}
      <section id="modos" className="mbl-surface--dark">
        <div className="mbl-wrap" style={{ paddingTop: 24 }}>
          <div className="mbl-eyebrow" style={{ color: '#0eb57d' }}>● Dos modos, una sola app</div>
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
                <div className="mbl-sticker" style={{ transform: 'rotate(-1deg)' }}>Alertas al 30%</div>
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

          <div className="mbl-trades-pile" style={{ marginTop: 44, marginBottom: 0 }}>
            {TRADES_STICKERS.map((t) => (
              <span key={t.label} className="mbl-trade-pill" style={{ transform: `rotate(${t.tilt})` }}>
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider from="#0b0d09" to="#e6fff5" />

      {/* 6. CATÁLOGO DIGITAL 3D + QR + OFFLINE Y SEGURIDAD (MENTA CLARO) */}
      <section id="catalogo" className="mbl-surface--mint">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow">● Catálogo Digital 3D + QR + PDF</div>
          <h2 className="mbl-h2">Tus productos en una galería 3D que vende sola.</h2>
          <p style={{ margin: '12px 0 26px', fontSize: 15.5, color: '#334155', maxWidth: 680 }}>
            Pruébalo en vivo: desliza y toca una tarjeta para voltearla. Comparte tu catálogo por código QR único, enlace
            web o PDF ejecutivo.
          </p>

          <div
            className="mbl-reveal"
            data-cursor="GIRAR"
            style={{
              borderRadius: 26,
              padding: '24px 0 28px',
              background: '#0b0d09',
              border: '2px solid #0b0d09',
              boxShadow: '6px 6px 0 #0eb57d',
              overflow: 'hidden',
            }}
          >
            <CircularGallery items={galleryItems} bend={2.0} />
          </div>

          {/* Franja corta: Sin internet + Seguridad + Respaldo */}
          <div className="mbl-bento-3 mbl-reveal" style={{ marginTop: 34 }}>
            <div className="mbl-card-solid">
              <strong style={{ fontSize: 18 }}>Funciona sin internet</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Registra ventas, pedidos y abonos incluso sin conexión; al reconectarte, tus datos se sincronizan con la
                nube para abrir tu cuenta en cualquier PC o celular.
              </p>
            </div>
            <div className="mbl-card-solid">
              <strong style={{ fontSize: 18 }}>Protegida con PIN o huella</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Bloquea el acceso a tus finanzas en el dispositivo con PIN o biometría y personaliza la app con 13 temas
                básicos o degradados Premium.
              </p>
            </div>
            <div className="mbl-card-solid">
              <strong style={{ fontSize: 18 }}>Copia de seguridad .json</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Exporta e importa respaldos locales en cualquier momento, incluso archivos recibidos por WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#e6fff5" to="#ffffff" />

      {/* 7. EJEMPLOS DE USO (BLANCO PURO) */}
      <section className="mbl-surface--white">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow">● Hecha para el trabajo de todos los días</div>
          <h2 className="mbl-h2">Una app útil tanto si produces como si revendes.</h2>

          <div className="mbl-testimonials-grid mbl-reveal">
            <div className="mbl-card-solid" style={{ background: '#e6fff5' }}>
              <div style={{ fontSize: 12, fontWeight: 900, color: '#078353', letterSpacing: '.08em' }}>SI FABRICAS</div>
              <h3 style={{ margin: '12px 0 8px', fontSize: 20, fontWeight: 900 }}>Conoce el costo real de cada pedido.</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#334155' }}>Registra materiales y tiempo de trabajo, calcula tu precio y descuenta insumos cuando avanzas con la producción.</p>
            </div>
            <div className="mbl-card-solid" style={{ background: '#ffffff' }}>
              <div style={{ fontSize: 12, fontWeight: 900, color: '#078353', letterSpacing: '.08em' }}>SI COBRAS POR ABONOS</div>
              <h3 style={{ margin: '12px 0 8px', fontSize: 20, fontWeight: 900 }}>Ten claro cuánto falta por cobrar.</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#334155' }}>Guarda cada pago en el pedido y consulta el saldo pendiente junto a la fecha de entrega.</p>
            </div>
            <div className="mbl-card-solid" style={{ background: '#e6fff5' }}>
              <div style={{ fontSize: 12, fontWeight: 900, color: '#078353', letterSpacing: '.08em' }}>SI REVENDES</div>
              <h3 style={{ margin: '12px 0 8px', fontSize: 20, fontWeight: 900 }}>Controla existencias y margen.</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#334155' }}>Registra compras, unidades y precios para saber qué tienes disponible y cuánto deja cada venta.</p>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider from="#ffffff" to="#0b0d09" />

      {/* 8. PLANES + TABLA DESPLEGABLE (OSCURO) */}
      <section id="planes" className="mbl-surface--dark">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow" style={{ color: '#0eb57d' }}>● Planes claros</div>
          <h2 className="mbl-h2">Prueba gratuita 15 días. Pro 30 días cuando quieras escalar.</h2>

          <div className="mbl-plans-grid mbl-reveal">
            <div className="mbl-panel-box" style={{ marginTop: 0, display: 'flex', flexDirection: 'column', color: '#0f172a' }}>
              <span className="mbl-sticker" style={{ alignSelf: 'flex-start' }}>15 días</span>
              <h3 style={{ margin: '14px 0 4px', fontSize: 28, fontWeight: 900, color: '#0f172a' }}>Prueba gratuita</h3>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#475569', marginBottom: 8 }}>Gratis por 15 días</div>
              <ul style={{ margin: '12px 0 24px', paddingLeft: 18, lineHeight: 1.85, fontSize: 13.5, color: '#1e293b', flex: 1 }}>
                <li>Modos Creo desde 0 y Compro y vendo</li>
                <li>Pedidos, inventario, abonos y Vista Lista</li>
                <li>Inversión, Mano de Obra, Ganancia y Comprobantes HD</li>
                <li>13 Temas Básicos, PIN/huella y nube</li>
              </ul>
              <button type="button" className="mbl-btn mbl-btn--white" style={{ width: '100%' }} onClick={() => handleAuthTransition('register')}>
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
                <h3 style={{ margin: '14px 0 4px', fontSize: 28, fontWeight: 900, color: '#0EB57D' }}>Pro 30 días</h3>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#6ee7b7', marginBottom: 8 }}>Activación por 30 días</div>
                <ul style={{ margin: '12px 0 24px', paddingLeft: 18, lineHeight: 1.85, fontSize: 13.5, color: '#f8fafc', flex: 1 }}>
                  <li>Incluye todo lo de la prueba gratuita</li>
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
                  onClick={() => handleAuthTransition('register')}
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
                      <th>Prueba 15d</th>
                      <th style={{ color: '#0eb57d' }}>Pro 30 días</th>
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

      {/* 9. CÓMO INSTALARLA + FAQ (BLANCO PURO) */}
      <section className="mbl-surface--white">
        <div className="mbl-wrap">
          <div className="mbl-eyebrow">● Instálala en 10 segundos</div>
          <h2 className="mbl-h2">Lleva My Balance en tu pantalla de inicio.</h2>

          <div className="mbl-install-grid mbl-reveal">
            <div className="mbl-card-solid">
              <strong>Android (Chrome)</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Toca el menú (⋮) arriba a la derecha y selecciona <strong>"Instalar aplicación"</strong>.
              </p>
            </div>
            <div className="mbl-card-solid">
              <strong>iPhone / iPad (Safari)</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Toca el botón <strong>Compartir</strong> abajo y elige <strong>"Agregar a inicio"</strong>.
              </p>
            </div>
            <div className="mbl-card-solid">
              <strong>Computador (PC / Mac)</strong>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#334155', lineHeight: 1.55 }}>
                Haz clic en el ícono de instalar en la barra de direcciones o usa el botón superior.
              </p>
            </div>
          </div>

          <div style={{ marginTop: 64 }}>
            <div className="mbl-eyebrow">● Preguntas frecuentes</div>
            <h2 className="mbl-h2" style={{ marginBottom: 24 }}>Dudas resueltas en segundos.</h2>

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
        </div>
      </section>

      {/* 10. CIERRE FULL-BLEED EN VERDE #0EB57D */}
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
              onClick={() => handleAuthTransition('register')}
            >
              <span>PROBAR GRATIS ↗</span>
            </button>
            <button type="button" className="mbl-btn mbl-btn--lg mbl-btn--white" onClick={() => handleAuthTransition('login')}>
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

      {/* FOOTER COMPLETO */}
      <footer className="mbl-surface--dark">
        <div className="mbl-wrap" style={{ paddingTop: 52, paddingBottom: 44 }}>
          <div className="mbl-footer-grid">
            <div>
              <strong style={{ fontSize: 18 }}>MY BALANCE</strong>
              <p style={{ fontSize: 13.5, color: '#94a3b8', marginTop: 8, lineHeight: 1.55 }}>
                Finanzas, inventario, cronograma automático y catálogo 3D para emprendedores.
              </p>
            </div>
            <div>
              <strong style={{ fontSize: 13, color: '#0eb57d', textTransform: 'uppercase' }}>Secciones</strong>
              <div className="mbl-footer-links">
                <a href="#strikes">Problemas</a>
                <a href="#como-funciona">Cómo funciona</a>
                <a href="#tablero">3 Cajas</a>
                <a href="#catalogo">Catálogo 3D</a>
                <a href="#planes">Planes</a>
              </div>
            </div>
            <div>
              <strong style={{ fontSize: 13, color: '#0eb57d', textTransform: 'uppercase' }}>Acceso</strong>
              <div className="mbl-footer-links">
                <button type="button" onClick={() => handleAuthTransition('register')}>Crear cuenta gratis</button>
                <button type="button" onClick={() => handleAuthTransition('login')}>Iniciar sesión</button>
              </div>
            </div>
            <div>
              <strong style={{ fontSize: 13, color: '#0eb57d', textTransform: 'uppercase' }}>Legal</strong>
              <div className="mbl-footer-links">
                <button type="button" onClick={() => setLegalModal('privacy')}>Política de privacidad</button>
                <button type="button" onClick={() => setLegalModal('terms')}>Términos de uso</button>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 32, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 12.5, color: '#64748b' }}>
            © {new Date().getFullYear()} My Balance · Todos los derechos reservados
          </div>
        </div>
      </footer>

      {/* MODAL LEGAL (Privacidad / Términos) */}
      {legalModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 130,
            background: 'rgba(0,0,0,0.68)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setLegalModal(null)}
        >
          <div
            style={{
              maxWidth: 520,
              width: '100%',
              background: '#ffffff',
              color: '#0b0d09',
              borderRadius: 20,
              padding: 24,
              border: '2px solid #0b0d09',
              boxShadow: '6px 6px 0 #0eb57d',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 10px', fontSize: 20, fontWeight: 900 }}>
              {legalModal === 'privacy' ? 'Política de Privacidad' : 'Términos de Uso'}
            </h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#334155' }}>
              {legalModal === 'privacy'
                ? 'My Balance almacena únicamente los datos necesarios para operar tu cuenta (correo, nombre de empresa, productos, pedidos y finanzas). Puedes exportar tu información en formato .json o eliminar tu cuenta por completo en cualquier momento desde Configuración.'
                : 'My Balance se ofrece tal cual para ayudarte a organizar tus finanzas, inventario y cronograma de producción. Eres responsable de conservar tus copias de respaldo locales (.json) y el acceso mediante PIN o contraseña.'}
            </p>
            <button
              type="button"
              className="mbl-btn mbl-btn--sm mbl-btn--dark"
              style={{ marginTop: 18 }}
              onClick={() => setLegalModal(null)}
            >
              <span>Cerrar</span>
            </button>
          </div>
        </div>
      )}

      {/* BOTÓN FLOTANTE VOLVER ARRIBA CON ANILLO DE PROGRESO */}
      <button
        type="button"
        className="mbl-back-top"
        aria-label="Volver arriba"
        data-cursor="SUBIR"
        onClick={() => scrollToTarget(0)}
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
