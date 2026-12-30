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

  // Serie de evolución de ingresos (Rendimiento Financiero) para el período seleccionado
  const trendSeries = useMemo(() => {
    const buckets = []
    if (period === 'week') {
      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
      for (let i = 6; i >= 0; i--) {
        const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i)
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
    } else if (period === 'month') {
      const daysInMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate()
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
        if (d.getFullYear() !== end.getFullYear() || d.getMonth() !== end.getMonth()) continue
        const day = d.getDate()
        const b = buckets.find((x) => day >= x.start && day <= x.end)
        if (b) b.value += Number(tx.amount) || 0
      }
    } else if (period === 'year') {
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
      for (let m = 0; m < 12; m++) buckets.push({ month: m, label: months[m], value: 0 })
      for (const tx of transactions) {
        if (tx.type !== 'ingreso') continue
        const d = new Date(tx.date)
        if (d.getFullYear() !== end.getFullYear()) continue
        const b = buckets[d.getMonth()]
        if (b) b.value += Number(tx.amount) || 0
      }
    } else {
      const spanMs = Math.max(86400000, end.getTime() - start.getTime())
      const steps = 6
      const stepMs = spanMs / steps
      for (let i = 0; i < steps; i++) {
        const sMs = start.getTime() + i * stepMs
        const eMs = i === steps - 1 ? end.getTime() + 1 : start.getTime() + (i + 1) * stepMs
        const d = new Date(sMs)
        buckets.push({
          sMs,
          eMs,
          label: `${d.getDate()}/${d.getMonth() + 1}`,
          value: 0,
        })
      }
      for (const tx of transactions) {
        if (tx.type !== 'ingreso') continue
        const t = new Date(tx.date).getTime()
        const b = buckets.find((x) => t >= x.sMs && t < x.eMs)
        if (b) b.value += Number(tx.amount) || 0
      }
    }
    return buckets
  }, [transactions, period, start, end])

  const maxTrend = Math.max(1, ...trendSeries.map((b) => b.value))

  const buildReportBlob = () =>
    new Promise((resolve) => {
      const w = 1080
      const h = 1920
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

      const roundRect = (x, y, rw, rh, r) => {
        const rad = Math.min(r, rw / 2, rh / 2)
        ctx.beginPath()
        ctx.moveTo(x + rad, y)
        ctx.arcTo(x + rw, y, x + rw, y + rh, rad)
        ctx.arcTo(x + rw, y + rh, x, y + rh, rad)
        ctx.arcTo(x, y + rh, x, y, rad)
        ctx.arcTo(x, y, x + rw, y, rad)
        ctx.closePath()
      }

      const drawCard = (x, y, rw, rh, r = 24, bg = '#ffffff') => {
        ctx.save()
        ctx.shadowColor = 'rgba(15, 23, 42, 0.07)'
        ctx.shadowBlur = 24
        ctx.shadowOffsetY = 8
        roundRect(x, y, rw, rh, r)
        ctx.fillStyle = bg
        ctx.fill()
        ctx.restore()
        roundRect(x, y, rw, rh, r)
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      const cs = getComputedStyle(document.documentElement)
      const primaryColor = cs.getPropertyValue('--primary').trim() || '#15b881'
      const primaryRgb = cs.getPropertyValue('--primary-rgb').trim() || '21, 184, 129'
      const sidebarColor = cs.getPropertyValue('--sidebar').trim() || '#122a22'

      // 1. Fondo general elegante
      ctx.fillStyle = '#f3f5fb'
      ctx.fillRect(0, 0, w, h)

      // 2. Cabecera ejecutiva con degradado y brillo ambiental según el tema actual
      const headerH = 260
      const hGrad = ctx.createLinearGradient(0, 0, w, headerH)
      hGrad.addColorStop(0, sidebarColor)
      hGrad.addColorStop(0.55, `rgba(${primaryRgb}, 0.88)`)
      hGrad.addColorStop(1, primaryColor)
      ctx.fillStyle = hGrad
      ctx.fillRect(0, 0, w, headerH)

      const glow = ctx.createRadialGradient(w - 140, 40, 20, w - 140, 40, 320)
      glow.addColorStop(0, `rgba(${primaryRgb}, 0.5)`)
      glow.addColorStop(1, `rgba(${primaryRgb}, 0)`)
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, headerH)

      // Insignia superior
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)'
      ctx.font = `700 18px ${font}`
      ctx.textAlign = 'left'
      ctx.fillText('MY BALANCE  ·  REPORTE FINANCIERO', 56, 68)

      // Nombre de la empresa
      ctx.fillStyle = '#ffffff'
      ctx.font = `800 44px ${font}`
      ctx.fillText(brandTitle, 56, 126)

      // Píldora de período
      const pillText = `Período: ${periodLabel}`
      ctx.font = `600 20px ${font}`
      const pillW = ctx.measureText(pillText).width + 40
      roundRect(56, 152, pillW, 44, 22)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.fillText(pillText, 76, 181)

      // Fecha de emisión a la derecha
      const emitted = new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
      ctx.textAlign = 'right'
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)'
      ctx.font = `500 18px ${font}`
      ctx.fillText(`Emitido: ${emitted}`, w - 56, 181)

      // 3. Tarjeta principal de Balance Neto (solapando ligeramente la cabecera)
      drawCard(56, 224, w - 112, 168, 26, '#ffffff')
      ctx.textAlign = 'left'
      ctx.fillStyle = '#64748b'
      ctx.font = `600 20px ${font}`
      ctx.fillText('BALANCE NETO DEL PERÍODO', 92, 272)

      ctx.fillStyle = stats.neto >= 0 ? '#0f172a' : '#b91c1c'
      ctx.font = `800 52px ${font}`
      ctx.fillText(formatCOP(stats.neto), 92, 336)

      // Badge de estado + resumen rápido a la derecha
      const statusLabel = stats.neto >= 0 ? 'Balance positivo' : 'Balance en negativo'
      ctx.font = `700 18px ${font}`
      const stW = ctx.measureText(statusLabel).width + 36
      roundRect(w - 92 - stW, 250, stW, 38, 19)
      ctx.fillStyle = stats.neto >= 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)'
      ctx.fill()
      ctx.textAlign = 'center'
      ctx.fillStyle = stats.neto >= 0 ? '#047857' : '#b91c1c'
      ctx.fillText(statusLabel, w - 92 - stW / 2, 275)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#64748b'
      ctx.font = `600 19px ${font}`
      ctx.fillText(`${stats.deliveredCount} pedidos entregados · ${stats.txCount} movs`, w - 92, 334)

      // Barra de proporción Ingresos vs Egresos dentro de la tarjeta
      const barX = 92
      const barY = 358
      const barW = w - 184
      const totalFlow = Math.max(1, stats.ingresos + stats.egresos)
      const inRatio = Math.min(1, Math.max(0, stats.ingresos / totalFlow))
      roundRect(barX, barY, barW, 12, 6)
      ctx.fillStyle = '#fee2e2'
      ctx.fill()
      if (inRatio > 0) {
        roundRect(barX, barY, Math.max(12, barW * inRatio), 12, 6)
        ctx.fillStyle = '#10b981'
        ctx.fill()
      }

      // 4. Dos tarjetas KPI: Inversión Disponible y Ganancia Neta
      const kpiW = (w - 112 - 24) / 2
      const kpiY = 416
      drawCard(56, kpiY, kpiW, 134, 22, '#ffffff')
      roundRect(56, kpiY + 22, 7, 90, 4)
      ctx.fillStyle = primaryColor
      ctx.fill()
      ctx.textAlign = 'left'
      ctx.fillStyle = '#64748b'
      ctx.font = `600 19px ${font}`
      ctx.fillText('Inversión disponible', 86, kpiY + 54)
      ctx.fillStyle = primaryColor
      ctx.font = `800 36px ${font}`
      ctx.fillText(formatCOP(stats.inversion), 86, kpiY + 104)

      const kpi2X = 56 + kpiW + 24
      drawCard(kpi2X, kpiY, kpiW, 134, 22, '#ffffff')
      roundRect(kpi2X, kpiY + 22, 7, 90, 4)
      ctx.fillStyle = '#10b981'
      ctx.fill()
      ctx.fillStyle = '#64748b'
      ctx.font = `600 19px ${font}`
      ctx.fillText('Ganancia neta', kpi2X + 30, kpiY + 54)
      ctx.fillStyle = '#047857'
      ctx.font = `800 36px ${font}`
      ctx.fillText(formatCOP(stats.ganancia), kpi2X + 30, kpiY + 104)

      // 5. Tarjeta de Desglose Detallado (con íconos de línea estilo comprobante)
      const drawBadgeIcon = (type, cx, cy, strokeColor, bgColor) => {
        ctx.save()
        roundRect(cx - 18, cy - 18, 36, 36, 10)
        ctx.fillStyle = bgColor
        ctx.fill()
        ctx.strokeStyle = strokeColor
        ctx.lineWidth = 2.2
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        if (type === 'income') {
          ctx.moveTo(cx - 9, cy + 5)
          ctx.lineTo(cx - 2, cy - 2)
          ctx.lineTo(cx + 3, cy + 2)
          ctx.lineTo(cx + 9, cy - 5)
          ctx.moveTo(cx + 4, cy - 5)
          ctx.lineTo(cx + 9, cy - 5)
          ctx.lineTo(cx + 9, cy)
        } else if (type === 'expense') {
          ctx.moveTo(cx - 9, cy - 5)
          ctx.lineTo(cx - 2, cy + 2)
          ctx.lineTo(cx + 3, cy - 2)
          ctx.lineTo(cx + 9, cy + 5)
          ctx.moveTo(cx + 4, cy + 5)
          ctx.lineTo(cx + 9, cy + 5)
          ctx.lineTo(cx + 9, cy)
        } else if (type === 'transfer') {
          ctx.moveTo(cx - 8, cy - 4)
          ctx.lineTo(cx + 8, cy - 4)
          ctx.moveTo(cx + 4, cy - 8)
          ctx.lineTo(cx + 8, cy - 4)
          ctx.lineTo(cx + 4, cy)
          ctx.moveTo(cx + 8, cy + 4)
          ctx.lineTo(cx - 8, cy + 4)
          ctx.moveTo(cx - 4, cy)
          ctx.lineTo(cx - 8, cy + 4)
          ctx.lineTo(cx - 4, cy + 8)
        } else if (type === 'cash') {
          roundRect(cx - 9, cy - 6, 18, 12, 2.5)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(cx, cy, 2.4, 0, Math.PI * 2)
        } else {
          ctx.moveTo(cx - 8, cy)
          ctx.lineTo(cx + 8, cy)
          ctx.moveTo(cx, cy - 8)
          ctx.lineTo(cx, cy + 8)
        }
        ctx.stroke()
        ctx.restore()
      }

      const detY = 574
      const rows = [
        ['Ingresos totales', formatCOP(stats.ingresos), '#047857', '#10b981', 'rgba(16, 185, 129, 0.14)', 'income'],
        ['Egresos totales', formatCOP(stats.egresos), '#b91c1c', '#ef4444', 'rgba(239, 68, 68, 0.13)', 'expense'],
        ['Transferencia (Entró / Salió)', `${formatCOP(stats.transfIn)} / ${formatCOP(stats.transfOut)}`, '#0f172a', primaryColor, `rgba(${primaryRgb}, 0.14)`, 'transfer'],
        ['Efectivo (Entró / Salió)', `${formatCOP(stats.efectIn)} / ${formatCOP(stats.efectOut)}`, '#0f172a', '#0ea5e9', 'rgba(14, 165, 233, 0.14)', 'cash'],
        ['Movimientos extra (Ing / Egr)', `${formatCOP(stats.extraIngresos)} / ${formatCOP(stats.extraEgresos)} (${stats.extraCount})`, '#334155', '#f59e0b', 'rgba(245, 158, 11, 0.14)', 'extra'],
      ]
      drawCard(56, detY, w - 112, 386, 24, '#ffffff')
      ctx.textAlign = 'left'
      ctx.fillStyle = '#0f172a'
      ctx.font = `800 22px ${font}`
      ctx.fillText('Desglose financiero', 90, detY + 48)

      let ry = detY + 76
      rows.forEach(([label, val, color, iconColor, iconBg, iconType], idx) => {
        if (idx % 2 === 0) {
          roundRect(76, ry - 4, w - 152, 54, 14)
          ctx.fillStyle = '#f8fafc'
          ctx.fill()
        }
        drawBadgeIcon(iconType, 108, ry + 23, iconColor, iconBg)

        ctx.textAlign = 'left'
        ctx.fillStyle = '#475569'
        ctx.font = `600 20px ${font}`
        ctx.fillText(label, 140, ry + 30)

        ctx.textAlign = 'right'
        ctx.fillStyle = color
        ctx.font = `700 21px ${font}`
        ctx.fillText(val, w - 92, ry + 30)
        ry += 58
      })

      // 6. Tarjeta de Rendimiento Financiero (Gráfica de evolución en línea)
      const lineCardY = 984
      drawCard(56, lineCardY, w - 112, 376, 24, '#ffffff')
      ctx.textAlign = 'left'
      ctx.fillStyle = '#0f172a'
      ctx.font = `800 22px ${font}`
      ctx.fillText('Rendimiento financiero (evolución)', 90, lineCardY + 48)

      const lpLeft = 104
      const lpRight = w - 104
      const lpTop = lineCardY + 86
      const lpH = 216
      const lpW = lpRight - lpLeft

      for (let g = 0; g <= 3; g++) {
        const gy = lpTop + (lpH / 3) * g
        ctx.beginPath()
        ctx.moveTo(lpLeft, gy)
        ctx.lineTo(lpRight, gy)
        ctx.strokeStyle = g === 3 ? '#cbd5e1' : '#e2e8f0'
        ctx.lineWidth = g === 3 ? 2 : 1.2
        ctx.stroke()
      }

      const tPts = trendSeries.map((b, i) => ({
        x: lpLeft + (trendSeries.length <= 1 ? lpW / 2 : (i / (trendSeries.length - 1)) * lpW),
        y: lpTop + lpH - (b.value / maxTrend) * (lpH - 24),
        label: b.label,
        value: b.value,
      }))

      if (tPts.length > 1) {
        const areaGrad = ctx.createLinearGradient(0, lpTop, 0, lpTop + lpH)
        areaGrad.addColorStop(0, `rgba(${primaryRgb}, 0.34)`)
        areaGrad.addColorStop(1, `rgba(${primaryRgb}, 0.02)`)
        ctx.beginPath()
        ctx.moveTo(tPts[0].x, lpTop + lpH)
        tPts.forEach((p) => ctx.lineTo(p.x, p.y))
        ctx.lineTo(tPts[tPts.length - 1].x, lpTop + lpH)
        ctx.closePath()
        ctx.fillStyle = areaGrad
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(tPts[0].x, tPts[0].y)
        tPts.forEach((p) => ctx.lineTo(p.x, p.y))
        ctx.strokeStyle = primaryColor
        ctx.lineWidth = 4.5
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.stroke()
      }

      tPts.forEach((p, idx) => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = primaryColor
        ctx.lineWidth = 3.5
        ctx.stroke()

        const showLbl = trendSeries.length <= 8 || idx % 2 === 0
        if (showLbl) {
          ctx.textAlign = 'center'
          ctx.fillStyle = '#64748b'
          ctx.font = `600 16px ${font}`
          ctx.fillText(p.label, p.x, lpTop + lpH + 30)
        }
      })

      // 7. Tarjeta de Gráfica Comparativa con barras redondeadas y valores
      const chartCardY = 1384
      drawCard(56, chartCardY, w - 112, 430, 24, '#ffffff')
      ctx.textAlign = 'left'
      ctx.fillStyle = '#0f172a'
      ctx.font = `800 22px ${font}`
      ctx.fillText('Comparativa del período', 90, chartCardY + 48)

      const plotTop = chartCardY + 96
      const plotH = 240
      const plotLeft = 96
      const plotRight = w - 96

      // Líneas guía horizontales
      for (let g = 0; g <= 3; g++) {
        const gy = plotTop + (plotH / 3) * g
        ctx.beginPath()
        ctx.moveTo(plotLeft, gy)
        ctx.lineTo(plotRight, gy)
        ctx.strokeStyle = g === 3 ? '#cbd5e1' : '#e2e8f0'
        ctx.lineWidth = g === 3 ? 2 : 1.2
        ctx.stroke()
      }

      const bars = [
        { label: 'Ingresos', val: stats.ingresos, c1: '#34d399', c2: '#059669' },
        { label: 'Egresos', val: stats.egresos, c1: '#f87171', c2: '#dc2626' },
        { label: 'Inversión', val: Math.max(0, stats.inversion), c1: primaryColor, c2: sidebarColor },
        { label: 'Ganancia', val: Math.max(0, stats.ganancia), c1: '#38bdf8', c2: '#0284c7' },
      ]
      const colW = (plotRight - plotLeft) / bars.length
      bars.forEach((b, i) => {
        const bw = 110
        const bx = plotLeft + i * colW + (colW - bw) / 2
        const bh = Math.max(12, Math.round((b.val / maxBar) * (plotH - 22)))
        const by = plotTop + plotH - bh

        const bGrad = ctx.createLinearGradient(bx, by, bx, plotTop + plotH)
        bGrad.addColorStop(0, b.c1)
        bGrad.addColorStop(1, b.c2)
        roundRect(bx, by, bw, bh, 14)
        ctx.fillStyle = bGrad
        ctx.fill()

        // Valor arriba de la barra
        ctx.textAlign = 'center'
        ctx.fillStyle = '#0f172a'
        ctx.font = `700 18px ${font}`
        ctx.fillText(formatCOP(b.val), bx + bw / 2, by - 12)

        // Etiqueta debajo
        ctx.fillStyle = '#475569'
        ctx.font = `700 19px ${font}`
        ctx.fillText(b.label, bx + bw / 2, plotTop + plotH + 36)
      })

      // 7. Pie de página
      ctx.textAlign = 'center'
      ctx.fillStyle = '#94a3b8'
      ctx.font = `600 18px ${font}`
      ctx.fillText(`Balance oficial generado con My Balance · ${brandTitle}`, w / 2, h - 44)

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
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Rendimiento financiero</div>
          <div style={{ background: 'var(--surface-sub)', border: '1px solid var(--border)', borderRadius: 12, padding: '8px 6px 4px' }}>
            <svg viewBox="0 0 360 110" width="100%" height="auto" role="img" aria-label="Evolución de ingresos">
              <defs>
                <linearGradient id="balTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {(() => {
                const pts = trendSeries.map((b, i) => ({
                  x: 18 + (trendSeries.length <= 1 ? 162 : (i / (trendSeries.length - 1)) * 324),
                  y: 84 - (b.value / maxTrend) * 66,
                  label: b.label,
                }))
                const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
                const areaD = pts.length > 1 ? `${lineD} L ${pts[pts.length - 1].x} 86 L ${pts[0].x} 86 Z` : ''
                return (
                  <>
                    {areaD && <path d={areaD} fill="url(#balTrendGrad)" />}
                    {lineD && <path d={lineD} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                    {pts.map((p, idx) => (
                      <g key={p.label}>
                        <circle cx={p.x} cy={p.y} r="3" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
                        {(trendSeries.length <= 7 || idx % 2 === 0) && (
                          <text x={p.x} y="102" textAnchor="middle" fontSize="8.5" fill="var(--muted)" fontWeight="600">
                            {p.label}
                          </text>
                        )}
                      </g>
                    ))}
                  </>
                )
              })()}
            </svg>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Gráfica comparativa</div>
          <div className="chart-bars" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              { label: 'Ingresos', val: stats.ingresos, color: '#10b981' },
              { label: 'Egresos', val: stats.egresos, color: '#ef4444' },
              { label: 'Inversión', val: Math.max(0, stats.inversion), color: 'var(--primary)' },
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

        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={handleExportExcelCsv}>
            Excel
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleShareReport}>
            Compartir
          </button>
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, onClose)}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
