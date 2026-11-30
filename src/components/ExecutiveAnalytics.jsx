import { useMemo, useState } from 'react'
import { formatCOP } from '../lib/storage'

function formatShortMoney(val) {
  const n = Number(val) || 0
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1000) return `$${Math.round(n / 1000)}K`
  return `$${Math.round(n)}`
}

export default function ExecutiveAnalytics({ transactions = [], orders = [], clients = {} }) {
  const [range, setRange] = useState('week') // 'week' | 'month' | 'year'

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

  // Top productos más vendidos
  const topProducts = useMemo(() => {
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
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 4)
  }, [orders])

  // Mejores clientes recurrentes
  const topClients = useMemo(() => {
    const map = {}
    for (const o of orders) {
      const rawName = String(o.clientName || '').trim()
      if (!rawName) continue
      const key = rawName.toLowerCase()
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
    return Object.values(map).sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 4)
  }, [orders, clients])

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

  return (
    <div className="card">
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <h3 className="card-title">Rendimiento Financiero</h3>
          <div className="card-sub">
            Ingresos acumulados: <strong>{formatCOP(totalPeriod)}</strong>
            {trendPct !== 0 && (
              <span
                className={`badge ${trendPct > 0 ? 'badge-success' : 'badge-danger'}`}
                style={{ marginLeft: 8 }}
              >
                {trendPct > 0 ? `+${trendPct}%` : `${trendPct}%`} tendencia
              </span>
            )}
          </div>
        </div>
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
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Gráfica ejecutiva de línea con área sombreada */}
      <div className="exec-chart-wrap">
        <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="auto" role="img" aria-label="Gráfica de rendimiento financiero">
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
          {areaPath && <path d={areaPath} fill="url(#execAreaGrad)" />}

          {/* Línea principal */}
          {linePath && (
            <path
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
              <g key={p.label}>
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
      </div>

      {/* Top Productos + Mejores Clientes */}
      {(topProducts.length > 0 || topClients.length > 0) && (
        <div className="grid-2" style={{ marginTop: 14, gap: 12 }}>
          <div className="color-row" style={{ marginBottom: 0 }}>
            <strong style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>Productos más vendidos</strong>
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

          <div className="color-row" style={{ marginBottom: 0 }}>
            <strong style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>Mejores clientes</strong>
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
      )}
    </div>
  )
}
