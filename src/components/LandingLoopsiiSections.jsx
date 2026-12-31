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
import { LiquidRibbonTransition, OrbitalBlueprintTransition, ToolsAmbientShader } from './LandingTransitions'
import Particles from './Particles'
import './LandingLoopsiiSections.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

function FloatingDecor({ src, className, opacity = 0.72 }) {
  const ref = useRef(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    const radius = 135
    let visible = false
    let listening = false
    let raf = 0
    let lastEvent = null

    const applyMove = () => {
      raf = 0
      const el = ref.current
      const e = lastEvent
      if (!el || !e) return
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

    const onMove = (e) => {
      lastEvent = e
      if (!raf) raf = requestAnimationFrame(applyMove)
    }

    const startListening = () => {
      if (listening) return
      listening = true
      window.addEventListener('pointermove', onMove, { passive: true })
    }

    const stopListening = () => {
      if (!listening) return
      listening = false
      window.removeEventListener('pointermove', onMove)
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting)
              if (visible) startListening()
              else stopListening()
            },
            { threshold: 0.01 }
          )
        : null

    if (observer) observer.observe(node)
    else startListening()

    return () => {
      observer?.disconnect()
      stopListening()
    }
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

function MiniBoxesPreview({ active = true }) {
  const [selected, setSelected] = useState('bolso')
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => {
      setSelected((prev) => {
        const idx = SIM_ITEMS.findIndex((i) => i.id === prev)
        return SIM_ITEMS[(idx + 1) % SIM_ITEMS.length].id
      })
    }, 2800)
    return () => clearInterval(id)
  }, [active])
  const cur = SIM_ITEMS.find((i) => i.id === selected) || SIM_ITEMS[0]
  return (
    <div className="mbl-lstack__stage">
      <div>
        <div className="mbl-mini-head">
          <span>Reparto en tus 3 cajas</span>
          <span style={{ color: '#059669', background: '#e6fff5', padding: '4px 10px', borderRadius: 999, fontSize: 12 }}>
            {formatCOP(cur.price)}
          </span>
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

      <div className="mbl-mini-chart">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 750, color: '#475569', marginBottom: 4 }}>
          <span>Evolución de tu balance</span>
          <span style={{ color: '#059669' }}>+18% este mes</span>
        </div>
        <svg viewBox="0 0 320 68" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="mblStackArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#15b881" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#15b881" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 56 C48 52 72 34 118 38 C164 42 192 18 242 22 C276 24 298 10 320 8 L320 68 L0 68 Z" fill="url(#mblStackArea)" />
          <path d="M0 56 C48 52 72 34 118 38 C164 42 192 18 242 22 C276 24 298 10 320 8" stroke="#15b881" strokeWidth="3" strokeLinecap="round" />
          <circle cx="242" cy="22" r="4.5" fill="#ffffff" stroke="#15b881" strokeWidth="2.5" />
          <circle cx="320" cy="8" r="4.5" fill="#15b881" />
        </svg>
      </div>

      <div style={{ background: '#f8fbf9', borderRadius: 14, padding: '12px 14px', border: '1px solid #e4eee8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>
          <span style={{ color: '#11223b' }}>Transferencia 65%</span>
          <span style={{ color: '#0d7a56' }}>Efectivo 35%</span>
        </div>
        <div className="mbl-mini-split">
          <span style={{ width: '65%', background: '#11223b' }} />
          <span style={{ width: '35%', background: '#15b881' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, fontSize: 11.5, fontWeight: 750 }}>
          <span style={{ color: '#557166' }}>Comprobantes y reportes</span>
          <span style={{ display: 'flex', gap: 6 }}>
            <em style={{ fontStyle: 'normal', padding: '3px 8px', borderRadius: 6, background: '#e6fff5', color: '#0d7a56' }}>PDF</em>
            <em style={{ fontStyle: 'normal', padding: '3px 8px', borderRadius: 6, background: '#e6fff5', color: '#0d7a56' }}>Excel</em>
            <em style={{ fontStyle: 'normal', padding: '3px 8px', borderRadius: 6, background: '#11223b', color: '#ffffff' }}>Imagen</em>
          </span>
        </div>
      </div>
    </div>
  )
}

function MiniModesPreview({ active = true }) {
  const [mode, setMode] = useState('create')
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => {
      setMode((prev) => (prev === 'create' ? 'resell' : 'create'))
    }, 3200)
    return () => clearInterval(id)
  }, [active])
  return (
    <div className="mbl-lstack__stage">
      <div>
        <div className="mbl-mini-head">
          <span>Forma de trabajar</span>
          <span style={{ color: '#0d7a56', background: '#e6fff5', padding: '4px 10px', borderRadius: 999, fontSize: 11.5 }}>
            {mode === 'create' ? 'Creo desde 0' : 'Compro y vendo'}
          </span>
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
          <div>
            <strong style={{ fontSize: 16, display: 'block' }}>{mode === 'create' ? 'Bolso Aurora tejido' : 'Tenis Urban Pro'}</strong>
            <small style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600 }}>
              {mode === 'create' ? 'Receta guardada · 2 h de trabajo' : 'Control por unidad · Sin alistamiento'}
            </small>
          </div>
          <span style={{ fontSize: 12, fontWeight: 900, padding: '6px 10px', borderRadius: 10, background: '#11223b', color: '#ffffff' }}>
            {mode === 'create' ? '$ 120.000' : '$ 180.000'}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
          {(mode === 'create'
            ? ['2 m Hilo algodón', '1 Broche magnético', '1 Correa cuero']
            : ['Costo $ 110.000', 'Ganancia $ 70.000', '14 en stock']
          ).map((chip) => (
            <span key={chip} style={{ fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 999, background: '#ffffff', border: '1px solid #d6e9de', color: '#11223b' }}>
              {chip}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ background: '#f8fbf9', borderRadius: 14, padding: 12, border: '1px solid #e4eee8' }}>
          <small style={{ fontSize: 11, fontWeight: 700, color: '#64748b', display: 'block' }}>
            {mode === 'create' ? 'Materiales en alerta' : 'Precio al por mayor'}
          </small>
          <strong style={{ fontSize: 15, fontWeight: 900, color: mode === 'create' ? '#d97706' : '#059669', display: 'block', marginTop: 4 }}>
            {mode === 'create' ? 'Correa · 20%' : '6+ uds · $ 155.000'}
          </strong>
        </div>
        <div style={{ background: '#f8fbf9', borderRadius: 14, padding: 12, border: '1px solid #e4eee8' }}>
          <small style={{ fontSize: 11, fontWeight: 700, color: '#64748b', display: 'block' }}>Margen real</small>
          <strong style={{ fontSize: 15, fontWeight: 900, color: '#0d7a56', display: 'block', marginTop: 4 }}>
            {mode === 'create' ? '42% utilidad' : '39% utilidad'}
          </strong>
        </div>
      </div>

      <div style={{ background: '#e6fff5', borderRadius: 12, padding: '10px 14px', fontSize: 12, fontWeight: 750, color: '#0d7a56', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{mode === 'create' ? 'Descuenta insumos al agendar' : 'Cambia de modo sin perder datos'}</span>
        <span>Activo ✓</span>
      </div>
    </div>
  )
}

function MiniGanttPreview({ active = true }) {
  const [activeIdx, setActiveIdx] = useState(0)
  const rows = [
    { title: 'Sara · Bolso Aurora', tag: 'Urgente', pct: '85%', left: '4%', width: '44%', color: '#15b881' },
    { title: 'Valentina · Strap Luna', tag: 'En turno', pct: '55%', left: '28%', width: '36%', color: '#0ea5e9' },
    { title: 'Lucía · Pedido x3', tag: 'Siguiente', pct: '25%', left: '48%', width: '38%', color: '#f59e0b' },
    { title: 'Camila · Kit Regalo', tag: 'Agendado', pct: '10%', left: '66%', width: '30%', color: '#11223b' },
  ]
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % rows.length)
    }, 2200)
    return () => clearInterval(id)
  }, [active])
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Agenda de entregas</span>
        <span style={{ padding: '4px 10px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 11 }}>
          Salta festivos solos
        </span>
      </div>

      <div className="mbl-mini-gantt" style={{ gap: 12 }}>
        {rows.map((row, idx) => (
          <div
            key={row.title}
            className="mbl-mini-gantt-row"
            style={{
              opacity: activeIdx === idx ? 1 : 0.62,
              transform: activeIdx === idx ? 'translateX(4px)' : 'translateX(0)',
              transition: 'opacity 0.35s ease, transform 0.35s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
              <span>{row.title}</span>
              <span style={{ color: activeIdx === idx ? '#0d7a56' : '#64748b', fontSize: 11 }}>
                {row.tag} · {row.pct}
              </span>
            </div>
            <div className="mbl-mini-gantt-track" style={{ height: 12 }}>
              <span
                className="mbl-mini-gantt-bar"
                style={{
                  left: row.left,
                  width: row.width,
                  background: row.color,
                  filter: activeIdx === idx ? 'brightness(1.06)' : 'none',
                  transition: 'filter 0.35s ease',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: '#f8fbf9', borderRadius: 12, padding: '10px 12px', border: '1px solid #e4eee8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 750, color: '#64748b' }}>
          <span>Lun</span>
          <span style={{ color: '#b45309' }}>Mar · Festivo</span>
          <span style={{ color: '#11223b', background: '#e6fff5', padding: '1px 7px', borderRadius: 6 }}>Mié · Hoy</span>
          <span>Jue</span>
          <span>Vie</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ background: '#e6fff5', borderRadius: 12, padding: '10px 12px', fontSize: 11.5, fontWeight: 750, color: '#0d7a56' }}>
          4 pedidos esta semana
        </div>
        <div style={{ background: '#11223b', borderRadius: 12, padding: '10px 12px', fontSize: 11.5, fontWeight: 750, color: '#ffffff', textAlign: 'center' }}>
          Ver calendario completo
        </div>
      </div>
    </div>
  )
}

function MiniCatalogPreview({ active = true }) {
  const [flipped, setFlipped] = useState(false)
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => {
      setFlipped((f) => !f)
    }, 3400)
    return () => clearInterval(id)
  }, [active])
  const qrPattern = [1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1]
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Catálogo con código QR</span>
        <button type="button" className="mbl-mini-pill" onClick={() => setFlipped((f) => !f)}>
          {flipped ? 'Ver foto' : 'Girar tarjeta ↻'}
        </button>
      </div>

      <div className="mbl-mini-flip-wrap" onClick={() => setFlipped((f) => !f)} style={{ flex: 1, minHeight: 190 }}>
        <div className={`mbl-mini-flip ${flipped ? 'is-flipped' : ''}`}>
          <div className="mbl-mini-flip-face mbl-mini-flip-face--front">
            <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.2)', fontSize: 11, fontWeight: 800 }}>
              OFERTA · -12%
            </span>
            <div>
              <div style={{ fontSize: 22, fontWeight: 900 }}>Bolso Circular</div>
              <div style={{ fontSize: 12.5, opacity: 0.88, marginTop: 4 }}>Toca la tarjeta para ver el precio</div>
            </div>
          </div>
          <div className="mbl-mini-flip-face mbl-mini-flip-face--back">
            <div style={{ fontSize: 11, fontWeight: 800, color: '#34d399', textTransform: 'uppercase' }}>Tu catálogo web</div>
            <div>
              <div style={{ fontSize: 19, fontWeight: 800 }}>Bolso Circular</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#34d399', marginTop: 4 }}>$ 105.000</div>
              <div style={{ fontSize: 12, color: '#94a3b8', textDecoration: 'line-through' }}>$ 120.000</div>
            </div>
            <div style={{ textAlign: 'center', padding: '9px 12px', borderRadius: 10, background: '#15b881', color: '#ffffff', fontSize: 12.5, fontWeight: 800 }}>
              Pedir por WhatsApp →
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#f8fbf9', borderRadius: 16, padding: 12, border: '1px solid #e4eee8' }}>
        <div className="mbl-mini-qr" aria-hidden="true">
          {qrPattern.map((on, idx) => (
            <i key={idx} className={on ? '' : 'off'} />
          ))}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ fontSize: 13.5, display: 'block', color: '#11223b' }}>Código QR único listo</strong>
          <small style={{ fontSize: 11.5, color: '#64748b', display: 'block', marginTop: 2 }}>
            Compártelo por enlace o descárgalo en PDF
          </small>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 800, padding: '4px 9px', borderRadius: 8, background: '#e6fff5', color: '#0d7a56' }}>Copiar link</span>
            <span style={{ fontSize: 11, fontWeight: 800, padding: '4px 9px', borderRadius: 8, background: '#11223b', color: '#ffffff' }}>Exportar PDF</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniSecurityPreview({ active = true }) {
  const [accent, setAccent] = useState('#15b881')
  const [pinCount, setPinCount] = useState(2)
  const swatches = ['#15b881', '#c53364', '#2563ab', '#d97706']
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => {
      setAccent((prev) => {
        const idx = swatches.indexOf(prev)
        return swatches[(idx + 1) % swatches.length]
      })
      setPinCount((c) => (c % 4) + 1)
    }, 2400)
    return () => clearInterval(id)
  }, [active])
  return (
    <div className="mbl-lstack__stage">
      <div className="mbl-mini-head">
        <span>Acceso protegido y temas</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontSize: 12 }}>
          <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#15b881', display: 'inline-block', animation: 'mblPulseDot 1.8s ease-in-out infinite' }} />
          En línea
        </span>
      </div>

      <div style={{ background: '#f8fbf9', borderRadius: 16, padding: 16, border: '1px solid #e4eee8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <strong style={{ fontSize: 14, display: 'block' }}>Clave de 4 números o huella</strong>
          <small style={{ color: '#64748b', fontSize: 11.5, display: 'block', marginTop: 2 }}>
            Bloqueo automático por inactividad
          </small>
        </div>
        <div className="mbl-mini-pins" aria-hidden="true">
          {[0, 1, 2, 3].map((dot) => (
            <i
              key={dot}
              style={{
                background: dot < pinCount ? accent : '#cbd5e1',
                transform: dot < pinCount ? 'scale(1.18)' : 'scale(1)',
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ background: '#f8fbf9', borderRadius: 14, padding: 12, border: '1px solid #e4eee8' }}>
          <small style={{ fontSize: 11, fontWeight: 700, color: '#64748b', display: 'block' }}>Modo sin internet</small>
          <strong style={{ fontSize: 13.5, fontWeight: 900, color: '#11223b', display: 'block', marginTop: 4 }}>Todo guardado</strong>
        </div>
        <div style={{ background: '#f8fbf9', borderRadius: 14, padding: 12, border: '1px solid #e4eee8' }}>
          <small style={{ fontSize: 11, fontWeight: 700, color: '#64748b', display: 'block' }}>Copia local</small>
          <strong style={{ fontSize: 13.5, fontWeight: 900, color: accent, display: 'block', marginTop: 4 }}>Archivo .json</strong>
        </div>
      </div>

      <div style={{ background: '#11223b', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#ffffff' }}>
        <span style={{ fontSize: 12, fontWeight: 750 }}>Elige tu color de marca:</span>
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
                border: accent === col ? '2.5px solid #ffffff' : '2px solid transparent',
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
    num: '01 / 05 · Finanzas',
    title: 'Sabes qué plata es tuya y cuál es del negocio',
    desc: 'Cada vez que vendes, la app separa lo de materiales, tu mano de obra y tu ganancia real para que nunca te confundas.',
    accent: 'linear-gradient(145deg, #0d7a56 0%, #15b881 100%)',
    bullets: [
      'Lleva separado lo de Transferencia y Efectivo',
      'Crea comprobantes de pago con los colores de tu marca',
      'Descarga tu balance en imagen o archivo para Excel',
      'Anota abonos y mira al instante cuánto falta por cobrar',
    ],
    Preview: MiniBoxesPreview,
  },
  {
    num: '02 / 05 · Productos',
    title: 'Sirve si fabricas o si compras para revender',
    desc: 'Usa el modo que mejor se acomode a tu negocio y cámbialo en cualquier momento sin perder tus datos.',
    accent: 'linear-gradient(145deg, #11223b 0%, #15805d 100%)',
    bullets: [
      'Guarda los materiales y el tiempo que toma hacer cada producto',
      'Recibe un aviso antes de quedarte sin materiales',
      'Controla tus unidades y ganancias si compras para revender',
      'Activa precios al por mayor y descuentos automáticos',
    ],
    Preview: MiniModesPreview,
  },
  {
    num: '03 / 05 · Entregas',
    title: 'Calcula cuándo entregas sin quedar mal',
    desc: 'Organiza tus pedidos según tu horario de trabajo y salta automáticamente tus días libres y festivos.',
    accent: 'linear-gradient(145deg, #0f172a 0%, #0d9488 100%)',
    bullets: [
      'Mira tus pedidos en lista o en línea de tiempo',
      'Marca pedidos urgentes y mueve fechas fácilmente',
      'Calendario con festivos de tu país y notas por día',
      'Calcula precios rápidos antes de confirmar un pedido',
    ],
    Preview: MiniGanttPreview,
  },
  {
    num: '04 / 05 · Catálogo',
    title: 'Tu catálogo con código QR para vender por WhatsApp',
    desc: 'Tus clientes escanean tu código QR desde el celular, ven tus productos con foto y precio y te escriben directo.',
    accent: 'linear-gradient(145deg, #064e3b 0%, #15b881 100%)',
    bullets: [
      'Código QR y enlace propio listos para compartir',
      'Tarjetas que giran para ver precio, oferta y botón de WhatsApp',
      'Descarga tu catálogo completo en PDF cuando lo necesites',
      'Oculta productos agotados en un solo toque',
    ],
    Preview: MiniCatalogPreview,
  },
  {
    num: '05 / 05 · Seguridad',
    title: 'Funciona sin internet y protege tu cuenta',
    desc: 'Sigue trabajando aunque no tengas señal y mantén tus cuentas seguras en tu celular o computador.',
    accent: 'linear-gradient(145deg, #0b0d09 0%, #11223b 100%)',
    bullets: [
      'Registra ventas sin internet; todo se guarda al reconectar',
      'Protege tu entrada con clave de 4 números o tu huella',
      'Guarda copias de seguridad en tu teléfono cuando quieras',
      'Cambia los colores de la app con temas claros, oscuros y degradados',
    ],
    Preview: MiniSecurityPreview,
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
    bg: '#ffffff',
    ink: '#11223b',
    geoColor: '#15b881',
    // Escudo multicapa con verificación y anillos de protección
    geo: (
      <svg viewBox="0 0 150 96" fill="none" aria-hidden="true">
        <circle className="mbl-geo-pulse" cx="48" cy="48" r="38" stroke="#15b881" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.5" />
        <path d="M48 12 L78 23 V46 C78 65 64 77 48 84 C32 77 18 65 18 46 V23 Z" fill="#15b881" />
        <path d="M48 20 L70 28 V46 C70 60 60 69 48 75 C36 69 26 60 26 46 V28 Z" fill="#11223b" opacity="0.14" />
        <path d="M36 47 L44.5 55.5 L61 38" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="94" y="34" width="42" height="7" rx="3.5" fill="#11223b" opacity="0.18" />
        <rect x="94" y="48" width="30" height="7" rx="3.5" fill="#15b881" opacity="0.65" />
        <rect x="94" y="62" width="22" height="7" rx="3.5" fill="#11223b" opacity="0.12" />
      </svg>
    ),
  },
  {
    id: 'terms',
    title: 'Términos de Uso',
    desc: 'Reglas claras sobre la prueba de 15 días, el Plan Pro de 30 días y el cuidado de tus copias de respaldo.',
    bg: '#11223b',
    ink: '#ffffff',
    geoColor: '#34d399',
    // Balanza de precisión con platillos en equilibrio
    geo: (
      <svg viewBox="0 0 150 96" fill="none" aria-hidden="true">
        <rect x="71" y="20" width="8" height="58" rx="4" fill="#ffffff" opacity="0.92" />
        <rect x="44" y="74" width="62" height="8" rx="4" fill="#ffffff" opacity="0.92" />
        <circle cx="75" cy="22" r="7" fill="#34d399" />
        <g className="mbl-geo-balance">
          <rect x="20" y="19" width="110" height="6" rx="3" fill="#34d399" />
          <path d="M28 25 L16 50 H40 Z" fill="#34d399" opacity="0.28" stroke="#34d399" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M122 25 L110 50 H134 Z" fill="#ffffff" opacity="0.22" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M14 50 Q28 60 42 50" stroke="#34d399" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M108 50 Q122 60 136 50" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    ),
  },
  {
    id: 'security',
    title: 'Seguridad de tu Cuenta',
    desc: 'Tu clave de 4 números y tu acceso sin internet se guardan protegidos y la app se bloquea sola si la dejas abierta.',
    bg: '#15b881',
    ink: '#ffffff',
    geoColor: '#11223b',
    // Candado arquitectónico con ojo de llave y señal protegida
    geo: (
      <svg viewBox="0 0 150 96" fill="none" aria-hidden="true">
        <path d="M30 42 V28 C30 16 39 8 51 8 C63 8 72 16 72 28 V42" stroke="#ffffff" strokeWidth="7.5" strokeLinecap="round" />
        <rect x="18" y="38" width="66" height="48" rx="14" fill="#11223b" />
        <circle className="mbl-geo-pulse" cx="51" cy="58" r="8" fill="#6ee7b7" />
        <rect x="47.5" y="61" width="7" height="12" rx="3.5" fill="#6ee7b7" />
        <path className="mbl-geo-pulse" d="M100 42 C108 42 114 48 114 56 C114 64 108 70 100 70" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.8" />
        <path className="mbl-geo-pulse" d="M106 31 C120 31 130 42 130 56 C130 70 120 81 106 81" stroke="#11223b" strokeWidth="4.5" strokeLinecap="round" opacity="0.35" />
      </svg>
    ),
  },
  {
    id: 'register',
    title: 'Crear Cuenta Gratis',
    desc: 'Activa tus 15 días de prueba en menos de un minuto y empieza a ordenar tu dinero hoy mismo.',
    bg: '#0d7a56',
    ink: '#ffffff',
    geoColor: '#a7f3d0',
    // Gráfica ascendente con barras y línea de tendencia
    geo: (
      <svg viewBox="0 0 150 96" fill="none" aria-hidden="true">
        <rect className="mbl-geo-bar" x="14" y="54" width="24" height="32" rx="7" fill="#a7f3d0" opacity="0.5" style={{ animationDelay: '0s' }} />
        <rect className="mbl-geo-bar" x="48" y="38" width="24" height="48" rx="7" fill="#6ee7b7" opacity="0.78" style={{ animationDelay: '0.3s' }} />
        <rect className="mbl-geo-bar" x="82" y="20" width="24" height="66" rx="7" fill="#ffffff" style={{ animationDelay: '0.6s' }} />
        <path d="M18 46 L52 30 L86 16 L124 10" stroke="#a7f3d0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle className="mbl-geo-pulse" cx="124" cy="10" r="6" fill="#ffffff" />
      </svg>
    ),
  },
  {
    id: 'login',
    title: 'Iniciar Sesión',
    desc: 'Entra con tu correo, usuario, teléfono o Google desde el celular o el computador.',
    bg: '#d7faeb',
    ink: '#11223b',
    geoColor: '#0d7a56',
    // Portal orbital con anillos de precisión y flecha de acceso
    geo: (
      <svg viewBox="0 0 150 96" fill="none" aria-hidden="true">
        <circle cx="52" cy="48" r="34" stroke="#0d7a56" strokeWidth="3.5" strokeDasharray="8 6" opacity="0.45" />
        <circle cx="52" cy="48" r="24" stroke="#15b881" strokeWidth="6" opacity="0.7" />
        <circle className="mbl-geo-pulse" cx="52" cy="48" r="12" fill="#11223b" />
        <path d="M78 48 H128 M112 32 L128 48 L112 64" stroke="#11223b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'contact',
    title: 'Ayuda y Contacto',
    desc: 'Si tienes dudas o quieres contarnos una idea, escríbenos a mybalanceservices@gmail.com.',
    bg: '#183052',
    ink: '#ffffff',
    geoColor: '#6ee7b7',
    // Burbujas de soporte conectadas con pulso suave
    geo: (
      <svg viewBox="0 0 150 96" fill="none" aria-hidden="true">
        <path d="M18 16 H86 C94 16 100 22 100 30 V48 C100 56 94 62 86 62 H40 L22 76 V62 H18 C10 62 4 56 4 48 V30 C4 22 10 16 18 16 Z" fill="#ffffff" opacity="0.95" />
        <circle className="mbl-geo-pulse" cx="32" cy="39" r="5" fill="#183052" />
        <circle className="mbl-geo-pulse" cx="52" cy="39" r="5" fill="#15b881" style={{ animationDelay: '0.25s' }} />
        <circle className="mbl-geo-pulse" cx="72" cy="39" r="5" fill="#183052" style={{ animationDelay: '0.5s' }} />
        <path d="M76 48 H128 C136 48 142 54 142 62 V72 C142 80 136 86 128 86 H120 V94 L106 86 H76 C68 86 62 80 62 72 V62 C62 54 68 48 76 48 Z" fill="#15b881" />
        <rect x="80" y="64" width="44" height="5" rx="2.5" fill="#11223b" opacity="0.4" />
        <rect x="80" y="74" width="28" height="5" rx="2.5" fill="#ffffff" opacity="0.85" />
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
  const stackSectionRef = useRef(null)
  const stackCardsRef = useRef([])
  const stackDimsRef = useRef([])
  const dialRef = useRef(null)
  const dialStageRef = useRef(null)
  const dialRingTicksRef = useRef(null)
  const legalTilesRef = useRef([])
  const [toolsVisible, setToolsVisible] = useState(false)

  useEffect(() => {
    const el = stackSectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setToolsVisible(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => setToolsVisible(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.01 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useGSAP(
    () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (reduced) return

      // 1. Sección 4: Animación real de entrada/salida al aterrizar en #funciones
      gsap.fromTo(
        '.mbl-lstack__head',
        { y: 38, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#funciones',
            start: 'top 15%',
            toggleActions: 'play reverse play reverse',
          },
        }
      )

      const cards = stackCardsRef.current.filter(Boolean)
      const dims = stackDimsRef.current

      if (cards[0]) {
        gsap.fromTo(
          cards[0],
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.75,
            delay: 0.12,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '#funciones',
              start: 'top 15%',
              toggleActions: 'play none none reverse',
            },
          }
        )
      }

      cards.forEach((card, i) => {
        if (i >= cards.length - 1) return
        const nextCard = cards[i + 1]
        const remaining = cards.length - 1 - i
        const targetScale = Math.max(0.84, 1 - remaining * 0.036)
        const targetDim = Math.min(0.42, remaining * 0.1)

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

      // 2. Sección 5: Aparición pausada en 3 tiempos exactos y reversa inversa antes de volver a Herramientas
      const dialEl = dialRef.current
      const stageEl = dialStageRef.current
      let cleanupPlanesReverse = null
      if (dialEl && stageEl) {
        gsap.set('.mbl-ldial__ring', { opacity: 0, scale: 0.5 })
        gsap.set('.mbl-ldial__card-shell', { opacity: 0, scale: 0.94, y: -60 })
        gsap.set('.mbl-ldial__card-top, .mbl-ldial__card-body', { opacity: 0, y: -70 })
        gsap.set('.mbl-ldial__head', { opacity: 0, y: -22 })

        const dialEntrance = gsap.timeline({ paused: true })
        dialEntrance
          // Paso 1: Círculo de rayitas
          .to('.mbl-ldial__ring', { opacity: 1, scale: 1, duration: 0.85, ease: 'power3.out' }, 0)
          // Paso 2: Cuadrado blanco base de las tarjetas (al terminar el círculo)
          .to('.mbl-ldial__card-shell', { opacity: 1, scale: 1, y: 0, duration: 0.55, stagger: 0.04, ease: 'power2.out' }, 0.85)
          // Paso 3: Contenido de las tarjetas subiendo desde abajo y título de la sección AL MISMO TIEMPO
          .to('.mbl-ldial__card-top, .mbl-ldial__card-body', { opacity: 1, y: 0, duration: 0.65, ease: 'back.out(1.25)' }, 1.4)
          .to('.mbl-ldial__head', { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out' }, 1.4)

        let reverseCallback = null
        let isReversing = false
        let reverseTimer = 0
        const finishReverse = () => {
          if (reverseTimer) {
            window.clearTimeout(reverseTimer)
            reverseTimer = 0
          }
          if (typeof reverseCallback === 'function') {
            const cb = reverseCallback
            reverseCallback = null
            cb()
          }
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              isReversing = false
            })
          })
        }
        dialEntrance.eventCallback('onReverseComplete', finishReverse)

        const dialTrigger = ScrollTrigger.create({
          trigger: dialEl,
          start: 'top 15%',
          onEnter: () => {
            if (!isReversing) dialEntrance.timeScale(1).play()
          },
          onEnterBack: () => {
            if (!isReversing) dialEntrance.timeScale(1).play()
          },
        })

        window.__mblReversePlanes = (onComplete) => {
          if (dialEntrance.progress() <= 0.02) {
            isReversing = false
            onComplete?.()
            return
          }
          isReversing = true
          reverseCallback = onComplete || null
          if (reverseTimer) window.clearTimeout(reverseTimer)
          const remainingMs = Math.ceil((dialEntrance.duration() * dialEntrance.progress()) / 1.35 * 1000) + 180
          reverseTimer = window.setTimeout(finishReverse, remainingMs)
          dialEntrance.timeScale(1.35).reverse()
        }

        cleanupPlanesReverse = () => {
          if (reverseTimer) window.clearTimeout(reverseTimer)
          dialTrigger.kill()
          if (window.__mblReversePlanes) delete window.__mblReversePlanes
        }

        const isSmall = window.innerWidth <= 600
        const stepDeg = isSmall ? 42 : 44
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

      // 3. Sección Final (Confianza): primero izquierda de arriba hacia abajo, luego tarjetas de la derecha
      const asideItems = gsap.utils.toArray('.mbl-llegal__aside > *')
      const tiles = legalTilesRef.current.filter(Boolean)

      const legalTl = gsap.timeline({
        scrollTrigger: {
          trigger: '#legal',
          start: 'top 25%',
          toggleActions: 'play none none reverse',
        },
      })

      if (asideItems.length) {
        legalTl.fromTo(
          asideItems,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            stagger: 0.11,
            ease: 'power3.out',
          },
          0
        )
      }

      if (tiles.length) {
        legalTl.fromTo(
          tiles,
          { z: -320, rotationX: -48, opacity: 0 },
          {
            z: 0,
            rotationX: 0,
            opacity: 1,
            duration: 0.68,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          asideItems.length ? '>-0.06' : 0
        )
      }

      return () => {
        cleanupPlanesReverse?.()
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
      {/* SECCIÓN 4 · HERRAMIENTAS (Tarjetas Apiladas 3D sobre fondo shader vivo en movimiento) */}
      <section id="funciones" ref={stackSectionRef} className="mbl-lstack">
        <ToolsAmbientShader />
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

                <div className="mbl-lstack__right">
                  <card.Preview active={toolsVisible} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <OrbitalBlueprintTransition />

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
                  <div className="mbl-ldial__card-shell">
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
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <LiquidRibbonTransition />

      {/* CIERRE FINAL · CONFIANZA, POLÍTICAS Y ACCESO (Menta Luminoso + Bloque Izquierdo Fijo) */}
      <footer id="legal" className="mbl-llegal">
        <div className="mbl-llegal__inner">
          <div className="mbl-llegal__layout">
            <aside className="mbl-llegal__aside">
              <div className="mbl-lkicker mbl-lkicker--navy">● Confianza y acceso</div>
              <h2 className="mbl-llegal__headline">Todo claro, seguro y listo para tu negocio.</h2>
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
