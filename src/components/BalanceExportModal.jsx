import { useMemo, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { formatCOP } from '../lib/storage'

export default function BalanceExportModal({
  companyName,
  transactions = [],
  deliveredOrders = [],
  splitConfig = { inversionPct: 40, gananciaPct: 60 },
  onClose,
  notify,
}) {
  const today = new Date()
  const isoToday = today.toISOString().slice(0, 10)
  const monthAgo = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10)

  const [period, setPeriod] = useState('month') // 'week' | 'month' | 'year' | 'custom'
  const [fromDate, setFromDate] = useState(monthAgo)
  const [toDate, setToDate] = useState(isoToday)

  const { start, end, periodLabel } = useMemo(() => {
    const now = new Date()
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

    if (period === 'week') {
      const s = new Date(now)
      s.setDate(now.getDate() - 6)
      s.setHours(0, 0, 0, 0)
      return { start: s, end: endOfToday, periodLabel: 'Últimos 7 días' }
    }
    if (period === 'month') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      return { start: s, end: endOfToday, periodLabel: 'Este mes' }
    }
    if (period === 'year') {
      const s = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0)
      return { start: s, end: endOfToday, periodLabel: `Año ${now.getFullYear()}` }
    }
    const s = new Date(`${fromDate}T00:00:00`)
    const e = new Date(`${toDate}T23:59:59`)
    return { start: s, end: e, periodLabel: `${fromDate} a ${toDate}` }
  }, [period, fromDate, toDate])

  const stats = useMemo(() => {
    const filteredTxs = transactions.filter((tx) => {
      const d = new Date(tx.date)
      return d >= start && d <= end
    })
    const filteredDelivered = deliveredOrders.filter((o) => {
      const d = new Date(o.deliveredAt || o.createdAt)
      return d >= start && d <= end
    })

    let ingresos = 0
    let egresos = 0
    let transf = 0
    let efectivo = 0

    for (const tx of filteredTxs) {
      if (tx.type === 'ingreso') {
        ingresos += Number(tx.amount) || 0
        if (tx.method === 'efectivo') efectivo += Number(tx.amount) || 0
        else transf += Number(tx.amount) || 0
      } else {
        egresos += Number(tx.amount) || 0
      }
    }

    const neto = ingresos - egresos
    const inversion = Math.round((neto * splitConfig.inversionPct) / 100)
    const ganancia = neto - inversion

    return {
      ingresos,
      egresos,
      neto,
      inversion,
      ganancia,
      transf,
      efectivo,
      txCount: filteredTxs.length,
      deliveredCount: filteredDelivered.length,
    }
  }, [transactions, deliveredOrders, start, end, splitConfig])

  const maxBar = Math.max(1, stats.ingresos, stats.egresos, Math.max(0, stats.neto))
  const totalMedio = Math.max(1, stats.transf + stats.efectivo)
  const transfPct = Math.round((stats.transf / totalMedio) * 100)
  const efectPct = 100 - transfPct

  const handleDownloadReport = () => {
    vibrateSoft(10)
    const w = 800
    const h = 920
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    ctx.fillStyle = '#111528'
    ctx.fillRect(0, 0, w, 140)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    ctx.fillText(`Balance · ${companyName || 'My Balance'}`, 48, 66)
    ctx.fillStyle = '#a5b4fc'
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    ctx.fillText(`Período: ${periodLabel}`, 48, 104)

    const rows = [
      ['Ingresos totales', formatCOP(stats.ingresos), '#065f46'],
      ['Egresos totales', formatCOP(stats.egresos), '#991b1b'],
      ['Balance neto', formatCOP(stats.neto), '#111827'],
      [`Inversión (${splitConfig.inversionPct}%)`, formatCOP(stats.inversion), '#5b5ce6'],
      [`Ganancia (${splitConfig.gananciaPct}%)`, formatCOP(stats.ganancia), '#047857'],
      ['Pedidos entregados', `${stats.deliveredCount}`, '#111827'],
      ['Movimientos registrados', `${stats.txCount}`, '#111827'],
    ]

    let y = 200
    for (const [label, val, color] of rows) {
      ctx.fillStyle = '#6b7280'
      ctx.font = '500 22px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(label, 48, y)
      ctx.fillStyle = color
      ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(val, w - 48, y)
      y += 58
    }

    // Gráfica de barras en el PNG
    const chartY = 650
    const bars = [
      { label: 'Ingresos', val: stats.ingresos, color: '#10b981' },
      { label: 'Egresos', val: stats.egresos, color: '#ef4444' },
      { label: 'Neto', val: Math.max(0, stats.neto), color: '#5b5ce6' },
    ]
    bars.forEach((b, i) => {
      const bx = 90 + i * 230
      const bh = Math.round((b.val / maxBar) * 150)
      ctx.fillStyle = b.color
      ctx.fillRect(bx, chartY + (150 - bh), 130, Math.max(8, bh))
      ctx.fillStyle = '#111827'
      ctx.font = '600 18px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(b.label, bx + 65, chartY + 180)
    })

    ctx.fillStyle = '#9ca3af'
    ctx.font = '500 15px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Generado por My Balance · Finanzas y Negocios', w / 2, h - 30)

    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `balance-${periodLabel.replace(/\s+/g, '-')}.png`
      a.click()
      URL.revokeObjectURL(url)
      notify('Balance exportado en imagen PNG')
    }, 'image/png')
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="receipt-card"
        style={{ maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="card-title">Exportar Balance Financiero</h3>
        <div className="card-sub">Resumen real sincronizado con tus movimientos</div>

        <div className="chip-box" style={{ marginTop: 10 }}>
          {[
            { id: 'week', label: 'Semana' },
            { id: 'month', label: 'Mes' },
            { id: 'year', label: 'Año' },
            { id: 'custom', label: 'Fecha personalizada' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip-option ${period === p.id ? 'active' : ''}`}
              onClick={() => {
                vibrateSoft(8)
                setPeriod(p.id)
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="grid-2" style={{ marginTop: 8 }}>
            <div>
              <label className="label">Desde</label>
              <input className="input" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div>
              <label className="label">Hasta</label>
              <input className="input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
        )}

        <div className="grid-2" style={{ marginTop: 12 }}>
          <div className="color-row" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 11 }}>Ingresos</div>
            <strong style={{ fontSize: 16, color: 'var(--success-text)' }}>{formatCOP(stats.ingresos)}</strong>
          </div>
          <div className="color-row" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 11 }}>Egresos</div>
            <strong style={{ fontSize: 16, color: 'var(--danger-text)' }}>{formatCOP(stats.egresos)}</strong>
          </div>
        </div>

        <div className="color-row" style={{ marginTop: 8 }}>
          <div className="row-between">
            <span className="muted" style={{ fontSize: 12 }}>Balance neto ({periodLabel})</span>
            <strong style={{ fontSize: 17 }}>{formatCOP(stats.neto)}</strong>
          </div>
          <div className="row-between" style={{ marginTop: 4, fontSize: 12 }}>
            <span className="muted">Pedidos entregados: <strong>{stats.deliveredCount}</strong></span>
            <span className="muted">Movimientos: <strong>{stats.txCount}</strong></span>
          </div>
        </div>

        {/* Gráfica 1: Comparativa Ingresos vs Egresos vs Neto */}
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Gráfica comparativa</div>
          <div className="chart-bars">
            {[
              { label: 'Ingresos', val: stats.ingresos, color: '#10b981' },
              { label: 'Egresos', val: stats.egresos, color: '#ef4444' },
              { label: 'Ganancia', val: Math.max(0, stats.ganancia), color: '#5b5ce6' },
            ].map((b) => {
              const hPct = Math.max(6, Math.round((b.val / maxBar) * 100))
              return (
                <div key={b.label} className="chart-col">
                  <div className="chart-col-track">
                    <div className="chart-col-fill" style={{ height: `${hPct}%`, background: b.color }} />
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 6 }}>{b.label}</div>
                  <div className="muted" style={{ fontSize: 10 }}>{formatCOP(b.val)}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Gráfica 2: Distribución Transferencia vs Efectivo */}
        <div style={{ marginTop: 12 }}>
          <div className="row-between" style={{ fontSize: 12 }}>
            <strong>Transferencia ({transfPct}%)</strong>
            <strong>Efectivo ({efectPct}%)</strong>
          </div>
          <div className="progress-track" style={{ height: 10, display: 'flex' }}>
            <div style={{ width: `${transfPct}%`, background: '#5b5ce6', height: '100%' }} />
            <div style={{ width: `${efectPct}%`, background: '#10b981', height: '100%' }} />
          </div>
        </div>

        <div className="row-between" style={{ marginTop: 16, gap: 8 }}>
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>
            Cerrar
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleDownloadReport}>
            Exportar PNG
          </button>
        </div>
      </div>
    </div>
  )
}
