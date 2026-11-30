import { useMemo, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'
import { formatCOP } from '../lib/storage'

export default function BalanceExportModal({
  companyName,
  transactions = [],
  orders = [],
  deliveredOrders = [],
  onClose,
  notify,
}) {
  const brandTitle = String(companyName || '').trim() || 'My Balance'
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

    const invRemByOrderId = {}
    const invRemByKey = {}
    for (const o of orders) {
      const invCost = Math.max(0, Number(o.investmentCost) || 0)
      invRemByOrderId[o.id] = invCost
      const legacyKey = `${o.clientName}__${o.productName}`
      invRemByKey[legacyKey] = (invRemByKey[legacyKey] || 0) + invCost
    }

    let ingresos = 0
    let egresos = 0
    let transfIn = 0
    let transfOut = 0
    let efectIn = 0
    let efectOut = 0
    let inversion = 0
    let ganancia = 0
    let extraIngresos = 0
    let extraEgresos = 0
    const extraList = []

    const chronological = [...filteredTxs].reverse()
    for (const tx of chronological) {
      const amount = Number(tx.amount) || 0
      const sign = tx.type === 'ingreso' ? 1 : -1
      const isTransf = tx.method === 'transferencia' || tx.method === 'cuenta'
      const isOrderTx = tx.kind === 'Abono' || tx.kind === 'Pago'

      if (tx.type === 'ingreso') {
        ingresos += amount
        if (isTransf) transfIn += amount
        else efectIn += amount
      } else {
        egresos += amount
        if (isTransf) transfOut += amount
        else efectOut += amount
      }

      if (isOrderTx && tx.type === 'ingreso') {
        let invPart = 0
        if (tx.orderId && invRemByOrderId[tx.orderId] !== undefined) {
          invPart = Math.min(amount, invRemByOrderId[tx.orderId])
          invRemByOrderId[tx.orderId] -= invPart
        } else {
          const baseProd = String(tx.productName || '').replace(/\s×\d+$/, '')
          const legacyKey = `${tx.clientName}__${baseProd}`
          const avail = invRemByKey[legacyKey] || 0
          invPart = Math.min(amount, avail)
          invRemByKey[legacyKey] = avail - invPart
        }
        const ganPart = amount - invPart
        inversion += invPart
        ganancia += ganPart
      } else {
        const targetBucket = tx.bucket || (tx.type === 'egreso' ? 'inversion' : 'ganancia')
        if (targetBucket === 'inversion') inversion += sign * amount
        else ganancia += sign * amount

        if (tx.type === 'ingreso') extraIngresos += amount
        else extraEgresos += amount
        extraList.push(tx)
      }
    }

    return {
      ingresos,
      egresos,
      neto: ingresos - egresos,
      inversion,
      ganancia,
      transfIn,
      transfOut,
      efectIn,
      efectOut,
      extraIngresos,
      extraEgresos,
      extraCount: extraList.length,
      txCount: filteredTxs.length,
      deliveredCount: filteredDelivered.length,
    }
  }, [transactions, orders, deliveredOrders, start, end])

  const maxBar = Math.max(1, stats.ingresos, stats.egresos, Math.max(0, stats.ganancia), Math.max(0, stats.inversion))

  const buildReportBlob = () =>
    new Promise((resolve) => {
      const w = 820
      const h = 1140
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
      ctx.textAlign = 'left'
      ctx.fillText(`Balance · ${brandTitle}`, 48, 66)
      ctx.fillStyle = '#a5b4fc'
      ctx.font = '600 18px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
      ctx.fillText(`Período: ${periodLabel}`, 48, 104)

      const rows = [
        ['Ingresos totales', formatCOP(stats.ingresos), '#065f46'],
        ['Egresos totales', formatCOP(stats.egresos), '#991b1b'],
        ['Balance neto', formatCOP(stats.neto), '#111827'],
        ['Inversión disponible', formatCOP(stats.inversion), '#5b5ce6'],
        ['Ganancia neta', formatCOP(stats.ganancia), '#047857'],
        ['Transferencia (Entró / Salió)', `${formatCOP(stats.transfIn)} / ${formatCOP(stats.transfOut)}`, '#111827'],
        ['Efectivo (Entró / Salió)', `${formatCOP(stats.efectIn)} / ${formatCOP(stats.efectOut)}`, '#111827'],
        ['Movimientos extra (Ing / Egr)', `${formatCOP(stats.extraIngresos)} / ${formatCOP(stats.extraEgresos)} (${stats.extraCount})`, '#374151'],
        ['Pedidos entregados', `${stats.deliveredCount}`, '#111827'],
      ]

      let y = 198
      for (const [label, val, color] of rows) {
        ctx.fillStyle = '#6b7280'
        ctx.font = '500 20px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText(label, 48, y)
        ctx.fillStyle = color
        ctx.font = 'bold 21px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
        ctx.textAlign = 'right'
        ctx.fillText(val, w - 48, y)
        y += 56
      }

      // Gráfica de barras en el PNG
      const chartY = 760
      const bars = [
        { label: 'Ingresos', val: stats.ingresos, color: '#10b981' },
        { label: 'Egresos', val: stats.egresos, color: '#ef4444' },
        { label: 'Inversión', val: Math.max(0, stats.inversion), color: '#5b5ce6' },
        { label: 'Ganancia', val: Math.max(0, stats.ganancia), color: '#0ea5e9' },
      ]
      bars.forEach((b, i) => {
        const bx = 75 + i * 180
        const bh = Math.round((b.val / maxBar) * 190)
        ctx.fillStyle = b.color
        ctx.fillRect(bx, chartY + (190 - bh), 110, Math.max(8, bh))
        ctx.fillStyle = '#111827'
        ctx.font = '600 17px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(b.label, bx + 55, chartY + 220)
      })

      ctx.fillStyle = '#9ca3af'
      ctx.font = '500 15px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`Balance oficial · ${brandTitle}`, w / 2, h - 32)

      canvas.toBlob((blob) => resolve(blob), 'image/png')
    })

  const handleDownloadReport = async () => {
    vibrateSoft(10)
    const blob = await buildReportBlob()
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `balance-${periodLabel.replace(/\s+/g, '-')}.png`
    a.click()
    URL.revokeObjectURL(url)
    notify('Balance exportado en imagen PNG')
  }

  const handleShareReport = async () => {
    vibrateSoft(10)
    const blob = await buildReportBlob()
    if (!blob) return
    const file = new File([blob], `balance-${periodLabel.replace(/\s+/g, '-')}.png`, { type: 'image/png' })
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Balance ${brandTitle} (${periodLabel})`,
        })
      } catch {
        // cancelado por el usuario
      }
    } else {
      handleDownloadReport()
    }
  }

  const handleExportExcelCsv = () => {
    vibrateSoft(10)
    const filteredTxs = transactions.filter((tx) => {
      const d = new Date(tx.date)
      return d >= start && d <= end
    })
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header = ['Fecha', 'Referencia', 'Tipo', 'Caja', 'Medio', 'Cliente', 'Producto', 'Concepto', 'Monto']
    const lines = [header.map(esc).join(',')]
    for (const tx of filteredTxs) {
      lines.push(
        [
          new Date(tx.date).toLocaleString('es-CO'),
          tx.reference || tx.id || '',
          tx.kind || tx.type || '',
          tx.bucket || (tx.kind === 'Abono' || tx.kind === 'Pago' ? 'Pedido' : ''),
          tx.method || '',
          tx.clientName || '',
          tx.productName || '',
          tx.desc || tx.title || '',
          tx.type === 'egreso' ? -(Number(tx.amount) || 0) : Number(tx.amount) || 0,
        ]
          .map(esc)
          .join(',')
      )
    }
    lines.push('')
    lines.push(['RESUMEN', periodLabel].map(esc).join(','))
    lines.push(['Ingresos totales', stats.ingresos].map(esc).join(','))
    lines.push(['Egresos totales', stats.egresos].map(esc).join(','))
    lines.push(['Balance neto', stats.neto].map(esc).join(','))
    lines.push(['Inversión disponible', stats.inversion].map(esc).join(','))
    lines.push(['Ganancia neta', stats.ganancia].map(esc).join(','))

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `balance-${periodLabel.replace(/\s+/g, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('Balance exportado en Excel (.csv)')
  }

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        style={{ maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="card-title">Exportar Balance Financiero</h3>
        <div className="card-sub">Resumen real de {brandTitle}</div>

        <div className="chip-box" style={{ marginTop: 10 }}>
          {[
            { id: 'week', label: 'Semana' },
            { id: 'month', label: 'Mes' },
            { id: 'year', label: 'Año' },
            { id: 'custom', label: 'Personalizado' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip-option ${period === p.id ? 'active' : ''}`}
              onClick={() => setPeriod(p.id)}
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
            <div className="muted" style={{ fontSize: 11 }}>Inversión disponible</div>
            <strong style={{ fontSize: 16, color: 'var(--primary)' }}>{formatCOP(stats.inversion)}</strong>
          </div>
          <div className="color-row" style={{ marginBottom: 0 }}>
            <div className="muted" style={{ fontSize: 11 }}>Ganancia neta</div>
            <strong style={{ fontSize: 16, color: 'var(--success-text)' }}>{formatCOP(stats.ganancia)}</strong>
          </div>
        </div>

        <div className="color-row" style={{ marginTop: 8 }}>
          <div className="row-between">
            <span className="muted" style={{ fontSize: 12 }}>Balance neto ({periodLabel})</span>
            <strong style={{ fontSize: 16 }}>{formatCOP(stats.neto)}</strong>
          </div>
          <div className="row-between" style={{ marginTop: 6, fontSize: 12 }}>
            <span className="muted">Transferencia:</span>
            <span>
              <strong style={{ color: 'var(--success-text)' }}>+{formatCOP(stats.transfIn)}</strong>{' / '}
              <strong style={{ color: 'var(--danger-text)' }}>-{formatCOP(stats.transfOut)}</strong>
            </span>
          </div>
          <div className="row-between" style={{ marginTop: 4, fontSize: 12 }}>
            <span className="muted">Efectivo:</span>
            <span>
              <strong style={{ color: 'var(--success-text)' }}>+{formatCOP(stats.efectIn)}</strong>{' / '}
              <strong style={{ color: 'var(--danger-text)' }}>-{formatCOP(stats.efectOut)}</strong>
            </span>
          </div>
          <div className="row-between" style={{ marginTop: 4, fontSize: 12 }}>
            <span className="muted">Movimientos extra ({stats.extraCount}):</span>
            <span>
              <strong>+{formatCOP(stats.extraIngresos)}</strong> / <strong>-{formatCOP(stats.extraEgresos)}</strong>
            </span>
          </div>
          <div className="row-between" style={{ marginTop: 4, fontSize: 12 }}>
            <span className="muted">Pedidos entregados: <strong>{stats.deliveredCount}</strong></span>
            <span className="muted">Total movs: <strong>{stats.txCount}</strong></span>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Gráfica comparativa</div>
          <div className="chart-bars" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              { label: 'Ingresos', val: stats.ingresos, color: '#10b981' },
              { label: 'Egresos', val: stats.egresos, color: '#ef4444' },
              { label: 'Inversión', val: Math.max(0, stats.inversion), color: '#5b5ce6' },
              { label: 'Ganancia', val: Math.max(0, stats.ganancia), color: '#0ea5e9' },
            ].map((b) => {
              const hPct = Math.max(6, Math.round((b.val / maxBar) * 100))
              return (
                <div key={b.label} className="chart-col">
                  <div className="chart-col-track">
                    <div className="chart-col-fill" style={{ height: `${hPct}%`, background: b.color }} />
                  </div>
                  <div style={{ fontSize: 10, fontWeight: 700, marginTop: 6 }}>{b.label}</div>
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={handleDownloadReport}>
            Imagen PNG
          </button>
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={handleExportExcelCsv}>
            Excel
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleShareReport}>
            Compartir
          </button>
          <button type="button" className="btn btn-outline" onClick={(e) => suctionClose(e, onClose)}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
