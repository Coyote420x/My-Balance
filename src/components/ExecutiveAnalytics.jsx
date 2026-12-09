import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatCOP } from '../lib/storage'
import AnimatedList from './AnimatedList'
import ProLockedWrap from './ProLockedWrap'

function formatShortMoney(val) {
  const n = Number(val) || 0
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1000) return `$${Math.round(n / 1000)}K`
  return `$${Math.round(n)}`
}

function ExecutiveAnalytics({
  transactions = [],
  orders = [],
  clients = {},
  hiddenClients = {},
  onDeleteClient,
  isPro = true,
  onRequirePro,
}) {
  const [range, setRange] = useState('week') // 'week' | 'month' | 'year'
  const [fullscreenMode, setFullscreenMode] = useState(null) // null | 'chart' | 'products' | 'clients'
  const [confirmClient, setConfirmClient] = useState(null)
  const chartSvgRef = useRef(null)
  const chartTriggerRef = useRef(null)
  const chartOriginRectRef = useRef(null)
  const linePathRef = useRef(null)
  const areaPathRef = useRef(null)
  const fsChartSvgRef = useRef(null)
  const fsLinePathRef = useRef(null)
  const fsAreaPathRef = useRef(null)
  const fsOverlayRef = useRef(null)
  const fsStageRef = useRef(null)
  const closingFsRef = useRef(false)

  const getChartTransformMetrics = () => {
    const vw = window.innerWidth || 390
    const vh = window.innerHeight || 844
    const isPortrait = vh > vw
    const finalW = isPortrait ? vh * 0.94 : Math.min(vw * 0.94, 1100)
    const finalH = isPortrait ? vw * 0.94 : vh * 0.9
    const rect = chartOriginRectRef.current
    if (!rect || !rect.width || !rect.height) {
      return { isPortrait, dx: 0, dy: 0, startScale: 0.55 }
    }
    const dx = rect.left + rect.width / 2 - vw / 2
    const dy = rect.top + rect.height / 2 - vh / 2
    const startScale = Math.max(0.28, Math.min(0.85, rect.width / finalW, rect.height / finalH))
    return { isPortrait, dx, dy, startScale }
  }

  const openFullscreen = (mode) => {
    if (!isPro) {
      onRequirePro?.('La analítica completa')
      return
    }
    closingFsRef.current = false
    if (mode === 'chart' && chartTriggerRef.current) {
      chartOriginRectRef.current = chartTriggerRef.current.getBoundingClientRect()
    }
    setFullscreenMode(mode)
  }

  const finishCloseFullscreen = () => {
    closingFsRef.current = false
    setFullscreenMode(null)
  }

  const closeFullscreen = () => {
    if (closingFsRef.current) return
    closingFsRef.current = true
    if (fsStageRef.current && fsOverlayRef.current) {
      if (fullscreenMode === 'chart') {
        const { isPortrait, dx, dy, startScale } = getChartTransformMetrics()
        const tl = gsap.timeline({ onComplete: finishCloseFullscreen })
        tl.to(fsStageRef.current, {
          scale: Math.max(0.24, startScale * 0.84),
          duration: 0.16,
          ease: 'power2.in',
          force3D: true,
        })
          .to(fsStageRef.current, {
            rotation: 0,
            duration: isPortrait ? 0.18 : 0.01,
            ease: 'power2.inOut',
            force3D: true,
          })
          .to(fsStageRef.current, {
            x: dx,
            y: dy,
            scale: startScale,
            opacity: 0,
            duration: 0.16,
            ease: 'power2.in',
            force3D: true,
          })
          .to(
            fsOverlayRef.current,
            { opacity: 0, duration: 0.18, ease: 'power2.in' },
            '-=0.14'
          )
      } else {
        const tl = gsap.timeline({ onComplete: finishCloseFullscreen })
        tl.to(fsStageRef.current, {
          scale: 0.88,
          opacity: 0,
          y: 16,
          duration: 0.22,
          ease: 'power2.in',
          force3D: true,
        }).to(
          fsOverlayRef.current,
          { opacity: 0, duration: 0.18, ease: 'power2.in' },
          '-=0.14'
        )
      }
    } else {
      finishCloseFullscreen()
    }
  }

  useLayoutEffect(() => {
    if (!fullscreenMode || !fsOverlayRef.current || !fsStageRef.current) return

    const ctx = gsap.context(() => {
      if (fullscreenMode === 'chart') {
        const { isPortrait, dx, dy, startScale } = getChartTransformMetrics()
        const stage = fsStageRef.current
        const overlay = fsOverlayRef.current
        const shrunkScale = Math.max(0.24, startScale * 0.84)

        // Estado inicial exacto: misma posición y tamaño que la gráfica en pantalla, fondo listo para blur
        gsap.set(overlay, { opacity: 0 })
        gsap.set(stage, {
          x: dx,
          y: dy,
          scale: startScale,
          rotation: 0,
          opacity: 1,
          transformOrigin: '50% 50%',
          force3D: true,
        })

        const tl = gsap.timeline()
        // 1. Aparece el fondo en blur dejando la gráfica en su posición y tamaño original
        tl.to(overlay, { opacity: 1, duration: 0.14, ease: 'power2.out' }, 0)
          // 2. Se recoge un poquito en su eje y se centra suavemente
          .to(
            stage,
            {
              x: 0,
              y: 0,
              scale: shrunkScale,
              duration: 0.16,
              ease: 'power2.out',
              force3D: true,
            },
            0.06
          )
          // 3. Giro rápido y fluido de 90° sobre su centro
          .to(stage, {
            rotation: isPortrait ? 90 : 0,
            duration: isPortrait ? 0.2 : 0.01,
            ease: 'power2.inOut',
            force3D: true,
          })
          // 4. Se amplía desde el centro hasta ocupar toda la pantalla
          .to(stage, {
            scale: 1,
            duration: 0.2,
            ease: 'power3.out',
            force3D: true,
          })
      } else {
        gsap.fromTo(
          fsOverlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: 'power2.out' }
        )
        gsap.fromTo(
          fsStageRef.current,
          { scale: 0.9, opacity: 0, y: 18, force3D: true },
          { scale: 1, opacity: 1, y: 0, duration: 0.28, ease: 'power3.out', force3D: true }
        )
      }
    })

    return () => ctx.revert()
  }, [fullscreenMode])

  useEffect(() => {
    return () => {
      if (typeof screen !== 'undefined' && screen.orientation?.unlock) {
        try {
          screen.orientation.unlock()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const series = useMemo(() => {
    const now = new Date()
    const buckets = []

    if (range === 'week') {
      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        buckets.push({ key, label: `${dayNames[d.getDay()]} ${d.getDate()}`, value: 0 })
      }
      for (const tx of transactions) {
        if (tx.type !== 'ingreso') continue
        const d = new Date(tx.date)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const b = buckets.find((x) => x.key === key)
        if (b) b.value += Number(tx.amount) || 0
      }
    } else if (range === 'month') {
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      const ranges = [
        { label: 'Sem 1', start: 1, end: 7 },
        { label: 'Sem 2', start: 8, end: 14 },
        { label: 'Sem 3', start: 15, end: 21 },
        { label: 'Sem 4', start: 22, end: daysInMonth },
      ]
      for (const r of ranges) buckets.push({ ...r, value: 0 })
      for (const tx of transactions) {
        if (tx.type !== 'ingreso') continue
        const d = new Date(tx.date)
        if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) continue
        const day = d.getDate()
        const b = buckets.find((x) => day >= x.start && day <= x.end)
        if (b) b.value += Number(tx.amount) || 0
      }
    } else {
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
      for (let m = 0; m < 12; m++) {
        buckets.push({ month: m, label: months[m], value: 0 })
      }
      for (const tx of transactions) {
        if (tx.type !== 'ingreso') continue
        const d = new Date(tx.date)
        if (d.getFullYear() !== now.getFullYear()) continue
        const b = buckets[d.getMonth()]
        if (b) b.value += Number(tx.amount) || 0
      }
    }
    return buckets
  }, [transactions, range])

  const totalPeriod = useMemo(() => series.reduce((s, b) => s + b.value, 0), [series])
  const peakPoint = useMemo(() => {
    let best = { idx: 0, value: 0, label: '' }
    series.forEach((b, idx) => {
      if (b.value >= best.value) best = { idx, value: b.value, label: b.label }
    })
    return best
  }, [series])

  const trendPct = useMemo(() => {
    if (series.length < 2) return 0
    const mid = Math.floor(series.length / 2)
    const firstHalf = series.slice(0, mid).reduce((s, b) => s + b.value, 0)
    const secondHalf = series.slice(mid).reduce((s, b) => s + b.value, 0)
    if (firstHalf === 0) return secondHalf > 0 ? 100 : 0
    return Math.round(((secondHalf - firstHalf) / firstHalf) * 100)
  }, [series])

  // Top productos más vendidos (lista completa + top 4)
  const allTopProducts = useMemo(() => {
    const map = {}
    for (const o of orders) {
      const items = Array.isArray(o.items) && o.items.length > 0
        ? o.items
        : [{ productName: o.productName, quantity: o.quantity || 1, subtotal: o.totalPrice || 0 }]
      for (const it of items) {
        const name = it.productName || 'Producto'
        if (!map[name]) map[name] = { name, qty: 0, revenue: 0 }
        map[name].qty += Number(it.quantity) || 1
        map[name].revenue += Number(it.subtotal) || 0
      }
    }
    return Object.values(map).sort((a, b) => b.revenue - a.revenue)
  }, [orders])
  const topProducts = allTopProducts.slice(0, 4)

  // Mejores clientes recurrentes (lista completa + top 4)
  const allTopClients = useMemo(() => {
    const map = {}
    for (const o of orders) {
      const rawName = String(o.clientName || '').trim()
      if (!rawName) continue
      const key = rawName.toLowerCase()
      if (hiddenClients?.[key]) continue
      if (!map[key]) {
        const savedClient = clients[key] || {}
        map[key] = {
          name: rawName,
          phone: o.clientPhone || savedClient.phone || '',
          ordersCount: 0,
          totalSpent: 0,
        }
      }
      map[key].ordersCount += 1
      map[key].totalSpent += Number(o.totalPrice) || 0
      if (!map[key].phone && o.clientPhone) map[key].phone = o.clientPhone
    }
    return Object.values(map).sort((a, b) => b.totalSpent - a.totalSpent)
  }, [orders, clients, hiddenClients])
  const topClients = allTopClients.slice(0, 4)

  // Coordenadas SVG de la gráfica ejecutiva (estilo línea + área degradada)
  const chartW = 540
  const chartH = 210
  const padL = 52
  const padR = 22
  const padT = 34
  const padB = 34
  const plotW = chartW - padL - padR
  const plotH = chartH - padT - padB
  const maxVal = Math.max(1000, ...series.map((s) => s.value)) * 1.18

  const points = series.map((b, i) => {
    const x = series.length === 1 ? padL + plotW / 2 : padL + (i / (series.length - 1)) * plotW
    const y = padT + plotH - (b.value / maxVal) * plotH
    return { ...b, x, y }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
    : ''

  const yTicks = [0, 0.33, 0.66, 1].map((t) => ({
    val: Math.round(maxVal * t),
    y: padT + plotH - t * plotH,
  }))

  const maxProdRev = Math.max(1, ...topProducts.map((p) => p.revenue))

  useGSAP(
    () => {
      if (linePathRef.current) {
        const len = linePathRef.current.getTotalLength?.() || 600
        gsap.fromTo(
          linePathRef.current,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 0.75, ease: 'power3.out' }
        )
      }
      if (areaPathRef.current) {
        gsap.fromTo(
          areaPathRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.6, delay: 0.12, ease: 'power2.out' }
        )
      }
      if (chartSvgRef.current) {
        const pts = chartSvgRef.current.querySelectorAll('.exec-data-pt')
        if (pts.length > 0) {
          gsap.fromTo(
            pts,
            { scale: 0.3, opacity: 0, transformOrigin: 'center center' },
            { scale: 1, opacity: 1, duration: 0.34, stagger: 0.035, delay: 0.14, ease: 'back.out(2)' }
          )
        }
      }
      if (fullscreenMode === 'chart') {
        if (fsLinePathRef.current) {
          const lenFs = fsLinePathRef.current.getTotalLength?.() || 600
          gsap.fromTo(
            fsLinePathRef.current,
            { strokeDasharray: lenFs, strokeDashoffset: lenFs },
            { strokeDashoffset: 0, duration: 0.75, ease: 'power3.out' }
          )
        }
        if (fsAreaPathRef.current) {
          gsap.fromTo(
            fsAreaPathRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 0.6, delay: 0.12, ease: 'power2.out' }
          )
        }
        if (fsChartSvgRef.current) {
          const fsPts = fsChartSvgRef.current.querySelectorAll('.exec-fs-data-pt')
          if (fsPts.length > 0) {
            gsap.fromTo(
              fsPts,
              { scale: 0.3, opacity: 0, transformOrigin: 'center center' },
              { scale: 1, opacity: 1, duration: 0.34, stagger: 0.035, delay: 0.14, ease: 'back.out(2)' }
            )
          }
        }
      }
    },
    { dependencies: [range, totalPeriod, fullscreenMode] }
  )

  return (
    <div className="card" data-tour="card-analitica">
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <h3 className="card-title">Rendimiento Financiero</h3>
          <div className="card-sub">
            Ingresos acumulados:{' '}
            <strong style={!isPro ? { filter: 'blur(5px)', userSelect: 'none', display: 'inline-block' } : undefined}>
              {formatCOP(totalPeriod)}
            </strong>
            {trendPct !== 0 && (
              <span
                className={`badge ${trendPct > 0 ? 'badge-success' : 'badge-danger'}`}
                style={{
                  marginLeft: 8,
                  ...(!isPro ? { filter: 'blur(4px)', userSelect: 'none' } : {}),
                }}
              >
                {trendPct > 0 ? `+${trendPct}%` : `${trendPct}%`} tendencia
              </span>
            )}
          </div>
        </div>
        <ProLockedWrap
          locked={!isPro}
          onLockedClick={() => onRequirePro?.('La analítica completa')}
          inline
          style={{ borderRadius: 10 }}
        >
          <div style={{ display: 'flex', gap: 4 }}>
            {[
              { id: 'week', label: 'Semanal' },
              { id: 'month', label: 'Mensual' },
              { id: 'year', label: 'Anual' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                className={`chip-option ${range === r.id ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: 11 }}
                onClick={() => {
                  if (!isPro) {
                    onRequirePro?.('La analítica completa')
                    return
                  }
                  setRange(r.id)
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </ProLockedWrap>
      </div>

      {/* Gráfica ejecutiva de línea con área sombreada (toca para expandir a pantalla completa horizontal) */}
      <ProLockedWrap
        locked={!isPro}
        onLockedClick={() => onRequirePro?.('La analítica completa')}
        style={{ borderRadius: 14 }}
      >
        <button
          ref={chartTriggerRef}
          type="button"
          className="exec-chart-wrap exec-chart-btn"
          style={!isPro ? { filter: 'blur(5.5px)', userSelect: 'none' } : undefined}
          onClick={() => openFullscreen('chart')}
          title="Toca para ver en pantalla completa horizontal"
        >
        <svg ref={chartSvgRef} viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="auto" role="img" aria-label="Gráfica de rendimiento financiero">
          <defs>
            <linearGradient id="execAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Gridlines horizontales y eje Y */}
          {yTicks.map((tk, i) => (
            <g key={i}>
              <line
                x1={padL}
                y1={tk.y}
                x2={chartW - padR}
                y2={tk.y}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray={i === 0 ? '' : '3 3'}
              />
              <text
                x={padL - 8}
                y={tk.y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--muted)"
                fontWeight="600"
              >
                {formatShortMoney(tk.val)}
              </text>
            </g>
          ))}

          {/* Área degradada bajo la curva */}
          {areaPath && <path ref={areaPathRef} d={areaPath} fill="url(#execAreaGrad)" />}

          {/* Línea principal */}
          {linePath && (
            <path
              ref={linePathRef}
              d={linePath}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Puntos de datos y etiquetas */}
          {points.map((p, idx) => {
            const isPeak = idx === peakPoint.idx && p.value > 0
            const showLabel = range !== 'year' || idx % 2 === 0 || isPeak
            return (
              <g key={p.label} className="exec-data-pt">
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isPeak ? 5.5 : 4}
                  fill="var(--card)"
                  stroke="var(--primary)"
                  strokeWidth={isPeak ? 3 : 2.5}
                />
                {(p.value > 0 && (range !== 'year' || isPeak)) && (
                  <text
                    x={p.x}
                    y={p.y - 11}
                    textAnchor="middle"
                    fontSize={isPeak ? '11' : '9.5'}
                    fontWeight="800"
                    fill={isPeak ? 'var(--primary)' : 'var(--text)'}
                  >
                    {formatShortMoney(p.value)}
                  </text>
                )}
                {showLabel && (
                  <text
                    x={p.x}
                    y={chartH - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--muted)"
                    fontWeight="600"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        <div className="muted" style={{ fontSize: 10, textAlign: 'right', padding: '0 6px 2px' }}>
          {isPro ? 'Toca la gráfica para ver en pantalla completa' : 'Desbloquea con Plan Pro'}
        </div>
        </button>
      </ProLockedWrap>

      {/* Top Productos + Mejores Clientes (ambos tocables para ver en pantalla completa vertical) */}
      {(topProducts.length > 0 || topClients.length > 0) && (
        <div className="grid-2" style={{ marginTop: 14, gap: 12 }}>
          <ProLockedWrap
            locked={!isPro}
            onLockedClick={() => onRequirePro?.('La analítica completa')}
            style={{ borderRadius: 14 }}
          >
            <div
              className="color-row kpi-card clickable"
              style={{ marginBottom: 0, cursor: 'pointer', height: '100%' }}
              onClick={() => openFullscreen('products')}
            >
              <div className="row-between" style={{ marginBottom: 8 }}>
                <strong style={{ fontSize: 12 }}>Productos más vendidos</strong>
                <span className="muted" style={{ fontSize: 10 }}>Ver todo</span>
              </div>
              <div style={!isPro ? { filter: 'blur(5px)', userSelect: 'none' } : undefined}>
                {topProducts.length === 0 ? (
                  <div className="muted" style={{ fontSize: 11 }}>Sin ventas registradas aún.</div>
                ) : (
                  topProducts.map((p) => {
                    const pct = Math.max(8, Math.round((p.revenue / maxProdRev) * 100))
                    return (
                      <div key={p.name} style={{ marginBottom: 8 }}>
                        <div className="row-between" style={{ fontSize: 11 }}>
                          <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '62%' }}>
                            {p.name} ({p.qty})
                          </span>
                          <span className="muted">{formatShortMoney(p.revenue)}</span>
                        </div>
                        <div className="progress-track" style={{ height: 5, marginTop: 4 }}>
                          <div className="progress-fill" style={{ width: `${pct}%`, background: 'var(--primary-gradient, var(--primary))' }} />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </ProLockedWrap>

          <ProLockedWrap
            locked={!isPro}
            onLockedClick={() => onRequirePro?.('La analítica completa')}
            style={{ borderRadius: 14 }}
          >
            <div
              className="color-row kpi-card clickable"
              style={{ marginBottom: 0, cursor: 'pointer', height: '100%' }}
              onClick={() => openFullscreen('clients')}
            >
              <div className="row-between" style={{ marginBottom: 8 }}>
                <strong style={{ fontSize: 12 }}>Mejores clientes</strong>
                <span className="muted" style={{ fontSize: 10 }}>Ver todo</span>
              </div>
              <div style={!isPro ? { filter: 'blur(5px)', userSelect: 'none' } : undefined}>
                {topClients.length === 0 ? (
                  <div className="muted" style={{ fontSize: 11 }}>Sin clientes registrados aún.</div>
                ) : (
                  topClients.map((c) => {
                    const cleanDigits = String(c.phone || '').replace(/\D/g, '')
                    return (
                      <div key={c.name} className="row-between" style={{ padding: '4px 0', fontSize: 11, borderBottom: '1px solid var(--border)' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                          <div className="muted" style={{ fontSize: 10 }}>
                            {c.ordersCount} {c.ordersCount === 1 ? 'pedido' : 'pedidos'} · {formatCOP(c.totalSpent)}
                          </div>
                        </div>
                        {cleanDigits.length >= 7 && (
                          <a
                            href={`https://wa.me/${cleanDigits}?text=${encodeURIComponent(`Hola ${c.name}, gracias por tu confianza.`)}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="btn btn-outline btn-sm"
                            style={{ padding: '3px 7px', fontSize: 10, textDecoration: 'none', color: 'var(--success-text)' }}
                            title="Escribir por WhatsApp"
                          >
                            WA
                          </a>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </ProLockedWrap>
        </div>
      )}

      {/* Pantalla completa horizontal para la Gráfica (Portal directo a body para evitar recorte o saltos) */}
      {fullscreenMode === 'chart' &&
        createPortal(
          <div ref={fsOverlayRef} className="exec-fs-overlay exec-fs-chart-overlay" style={{ opacity: 0 }} onClick={closeFullscreen}>
            <div ref={fsStageRef} className="exec-fs-landscape-stage" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h3 className="card-title" style={{ margin: 0 }}>Rendimiento Financiero</h3>
                <div className="muted" style={{ fontSize: 12 }}>
                  Total período: <strong>{formatCOP(totalPeriod)}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {[
                  { id: 'week', label: 'Semanal' },
                  { id: 'month', label: 'Mensual' },
                  { id: 'year', label: 'Anual' },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`chip-option ${range === r.id ? 'active' : ''}`}
                    style={{ padding: '5px 10px', fontSize: 11 }}
                    onClick={() => setRange(r.id)}
                  >
                    {r.label}
                  </button>
                ))}
                <button type="button" className="btn btn-primary btn-sm" onClick={closeFullscreen}>
                  Salir
                </button>
              </div>
            </div>

            <div className="exec-fs-chart-body">
              <svg ref={fsChartSvgRef} viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="execAreaGradFs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {yTicks.map((tk, i) => (
                  <g key={i}>
                    <line x1={padL} y1={tk.y} x2={chartW - padR} y2={tk.y} stroke="var(--border)" strokeWidth="1" strokeDasharray={i === 0 ? '' : '3 3'} />
                    <text x={padL - 8} y={tk.y + 4} textAnchor="end" fontSize="11" fill="var(--muted)" fontWeight="700">
                      {formatShortMoney(tk.val)}
                    </text>
                  </g>
                ))}
                {areaPath && <path ref={fsAreaPathRef} d={areaPath} fill="url(#execAreaGradFs)" />}
                {linePath && <path ref={fsLinePathRef} d={linePath} fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}
                {points.map((p, idx) => {
                  const isPeak = idx === peakPoint.idx && p.value > 0
                  return (
                    <g key={p.label} className="exec-fs-data-pt">
                      <circle cx={p.x} cy={p.y} r={isPeak ? 6.5 : 4.5} fill="var(--card)" stroke="var(--primary)" strokeWidth="3" />
                      {p.value > 0 && (
                        <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="11.5" fontWeight="800" fill={isPeak ? 'var(--primary)' : 'var(--text)'}>
                          {formatShortMoney(p.value)}
                        </text>
                      )}
                      <text x={p.x} y={chartH - 10} textAnchor="middle" fontSize="10.5" fill="var(--muted)" fontWeight="700">
                        {p.label}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>
          </div>,
          document.body
        )}

      {/* Pantalla completa vertical para Productos más vendidos */}
      {fullscreenMode === 'products' && (
        <div ref={fsOverlayRef} className="exec-fs-overlay" onClick={closeFullscreen}>
          <div ref={fsStageRef} className="exec-fs-vertical-stage" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <h3 className="card-title" style={{ margin: 0 }}>Productos más vendidos</h3>
                <div className="card-sub">Ranking completo por ingresos generados</div>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={closeFullscreen}>
                Salir
              </button>
            </div>
            {allTopProducts.length === 0 ? (
              <div className="muted" style={{ padding: '24px 0', textAlign: 'center' }}>Sin ventas registradas aún.</div>
            ) : (
              <AnimatedList
                items={allTopProducts}
                keyExtractor={(p) => p.name}
                gap={0}
                showGradients={false}
                renderItem={(p, i) => {
                  const pct = Math.max(8, Math.round((p.revenue / maxProdRev) * 100))
                  return (
                    <div style={{ padding: '12px 4px', borderBottom: '1px solid var(--border)' }}>
                      <div className="row-between">
                        <strong style={{ fontSize: 14 }}>#{i + 1} · {p.name}</strong>
                        <strong style={{ fontSize: 14, color: 'var(--primary)' }}>{formatCOP(p.revenue)}</strong>
                      </div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{p.qty} unidades vendidas</div>
                      <div className="progress-track" style={{ height: 7, marginTop: 8 }}>
                        <div className="progress-fill" style={{ width: `${pct}%`, background: 'var(--primary-gradient, var(--primary))' }} />
                      </div>
                    </div>
                  )
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Pantalla completa vertical para Mejores clientes */}
      {fullscreenMode === 'clients' && (
        <div ref={fsOverlayRef} className="exec-fs-overlay" onClick={closeFullscreen}>
          <div ref={fsStageRef} className="exec-fs-vertical-stage" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <h3 className="card-title" style={{ margin: 0 }}>Mejores clientes</h3>
                <div className="card-sub">Clientes recurrentes ordenados por total comprado</div>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={closeFullscreen}>
                Salir
              </button>
            </div>
            {allTopClients.length === 0 ? (
              <div className="muted" style={{ padding: '24px 0', textAlign: 'center' }}>Sin clientes registrados aún.</div>
            ) : (
              <AnimatedList
                items={allTopClients}
                keyExtractor={(c) => c.name}
                gap={0}
                showGradients={false}
                renderItem={(c, i) => {
                  const cleanDigits = String(c.phone || '').replace(/\D/g, '')
                  const isConfirming = confirmClient === c.name
                  return (
                    <div className="row-between" style={{ padding: '12px 4px', borderBottom: '1px solid var(--border)', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 14 }}>#{i + 1} · {c.name}</strong>
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                        {c.ordersCount} {c.ordersCount === 1 ? 'pedido' : 'pedidos'} · Total: <strong>{formatCOP(c.totalSpent)}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setConfirmClient(null)}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ background: 'var(--danger)' }}
                            onClick={() => {
                              onDeleteClient?.(c.name)
                              setConfirmClient(null)
                            }}
                          >
                            Eliminar
                          </button>
                        </>
                      ) : (
                        <>
                          {cleanDigits.length >= 7 && (
                            <a
                              href={`https://wa.me/${cleanDigits}?text=${encodeURIComponent(`Hola ${c.name}, gracias por tu confianza.`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-outline btn-sm"
                              style={{ textDecoration: 'none', color: 'var(--success-text)' }}
                            >
                              WhatsApp
                            </a>
                          )}
                          {onDeleteClient && (
                            <button
                              type="button"
                              className="btn-minus"
                              title="Eliminar cliente del listado"
                              aria-label={`Eliminar cliente ${c.name}`}
                              onClick={() => setConfirmClient(c.name)}
                            >
                              −
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  )
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(ExecutiveAnalytics)
