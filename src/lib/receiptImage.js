import { formatDateTime } from './scheduler'
import { formatCOP } from './storage'

function drawReceiptIcon(ctx, type, cx, cy, color) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (type === 'user') {
    ctx.beginPath()
    ctx.arc(0, -5, 4.5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-8, 9)
    ctx.quadraticCurveTo(-8, 2, 0, 2)
    ctx.quadraticCurveTo(8, 2, 8, 9)
    ctx.stroke()
  } else if (type === 'tag') {
    ctx.beginPath()
    ctx.moveTo(-8, -2)
    ctx.lineTo(-2, -8)
    ctx.lineTo(7, -8)
    ctx.lineTo(7, 1)
    ctx.lineTo(1, 7)
    ctx.closePath()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(2.5, -3.5, 1.5, 0, Math.PI * 2)
    ctx.fill()
  } else if (type === 'calendar') {
    ctx.beginPath()
    ctx.roundRect(-8, -6, 16, 14, 3)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-8, -1)
    ctx.lineTo(8, -1)
    ctx.moveTo(-4, -9)
    ctx.lineTo(-4, -5)
    ctx.moveTo(4, -9)
    ctx.lineTo(4, -5)
    ctx.stroke()
  } else if (type === 'transfer') {
    ctx.beginPath()
    ctx.moveTo(-8, -4)
    ctx.lineTo(8, -4)
    ctx.lineTo(4, -8)
    ctx.moveTo(8, 4)
    ctx.lineTo(-8, 4)
    ctx.lineTo(-4, 8)
    ctx.stroke()
  } else if (type === 'doc') {
    ctx.beginPath()
    ctx.roundRect(-7, -9, 14, 18, 2.5)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-4, -3)
    ctx.lineTo(4, -3)
    ctx.moveTo(-4, 1)
    ctx.lineTo(4, 1)
    ctx.moveTo(-4, 5)
    ctx.lineTo(1, 5)
    ctx.stroke()
  } else if (type === 'ticket') {
    ctx.beginPath()
    ctx.roundRect(-9, -6, 18, 12, 2.5)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-2, -6)
    ctx.lineTo(-2, 6)
    ctx.setLineDash([2, 2])
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.restore()
}

function getActiveThemePalette() {
  let r = 26
  let g = 177
  let b = 120
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--primary-rgb').trim()
    const parts = raw.split(',').map((n) => parseInt(n.trim(), 10))
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      ;[r, g, b] = parts
    }
  } catch {
    // fallback esmeralda
  }
  const mix = (a, c, t) => Math.round(a + (c - a) * t)
  return {
    dark1: `rgb(${mix(7, r, 0.16)}, ${mix(11, g, 0.16)}, ${mix(20, b, 0.16)})`,
    dark2: `rgb(${mix(11, r, 0.36)}, ${mix(16, g, 0.36)}, ${mix(28, b, 0.36)})`,
    dark3: `rgb(${mix(9, r, 0.24)}, ${mix(14, g, 0.24)}, ${mix(24, b, 0.24)})`,
    glow: `rgba(${r}, ${g}, ${b}, 0.42)`,
    glowEnd: `rgba(${r}, ${g}, ${b}, 0)`,
    kicker: `rgb(${mix(r, 255, 0.56)}, ${mix(g, 255, 0.56)}, ${mix(b, 255, 0.56)})`,
  }
}

export async function generateReceiptBlob(tx, companyName = 'My Balance') {
  const brandTitle = String(companyName || '').trim() || 'My Balance'
  const w = 1080
  const h = 1300
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  const isIn = tx.type === 'ingreso'
  const theme = getActiveThemePalette()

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

  const drawCard = (x, y, rw, rh, r = 28, bg = '#ffffff') => {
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

  // 1. Fondo general limpio
  ctx.fillStyle = '#f3f6fb'
  ctx.fillRect(0, 0, w, h)

  // 2. Cabecera ejecutiva con degradado coherente al tema activo
  const headerH = 276
  const hGrad = ctx.createLinearGradient(0, 0, w, headerH)
  hGrad.addColorStop(0, theme.dark1)
  hGrad.addColorStop(0.52, theme.dark2)
  hGrad.addColorStop(1, theme.dark3)
  ctx.fillStyle = hGrad
  ctx.fillRect(0, 0, w, headerH)

  const glow = ctx.createRadialGradient(w * 0.5, 90, 20, w * 0.5, 90, 420)
  glow.addColorStop(0, theme.glow)
  glow.addColorStop(1, theme.glowEnd)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, headerH)

  ctx.textAlign = 'center'
  ctx.fillStyle = theme.kicker
  ctx.font = `700 18px ${font}`
  ctx.fillText('MY BALANCE  ·  COMPROBANTE OFICIAL', w / 2, 74)

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 46px ${font}`
  ctx.fillText(brandTitle, w / 2, 136)

  const refText = `Ref: ${tx.reference || tx.id || '-'}`
  ctx.font = `600 19px ${font}`
  const refW = ctx.measureText(refText).width + 44
  roundRect(w / 2 - refW / 2, 160, refW, 40, 20)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(refText, w / 2, 187)

  // 3. Tarjeta Hero del Monto (solapando cabecera)
  drawCard(64, 232, w - 128, 306, 28, '#ffffff')

  const cx = w / 2
  const cy = 314
  ctx.beginPath()
  ctx.arc(cx, cy, 48, 0, Math.PI * 2)
  ctx.fillStyle = isIn ? 'rgba(26, 177, 120, 0.12)' : 'rgba(239, 68, 68, 0.12)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, 36, 0, Math.PI * 2)
  ctx.fillStyle = isIn ? '#1ab178' : '#ef4444'
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 36px ${font}`
  ctx.textAlign = 'center'
  ctx.fillText(isIn ? '✓' : '↑', cx, cy + 12)

  ctx.fillStyle = '#0b1220'
  ctx.font = `800 64px ${font}`
  ctx.fillText(`${isIn ? '+' : '-'}${formatCOP(tx.amount)}`, cx, 436)

  const statusText = isIn ? '✓  Ingreso aprobado' : '↑  Egreso registrado'
  ctx.font = `700 20px ${font}`
  const stW = ctx.measureText(statusText).width + 44
  roundRect(cx - stW / 2, 462, stW, 42, 21)
  ctx.fillStyle = isIn ? 'rgba(26, 177, 120, 0.14)' : 'rgba(239, 68, 68, 0.14)'
  ctx.fill()
  ctx.fillStyle = isIn ? '#0d7a52' : '#b91c1c'
  ctx.fillText(statusText, cx, 490)

  // 4. Tarjeta de Detalle de la transacción (con íconos en lugar de puntos)
  const detY = 568
  drawCard(64, detY, w - 128, 672, 28, '#ffffff')

  ctx.textAlign = 'left'
  ctx.fillStyle = '#0b1220'
  ctx.font = `800 25px ${font}`
  ctx.fillText('Detalle de la transacción', 104, detY + 60)

  const methodLabel =
    String(tx.method || '').toLowerCase() === 'cuenta'
      ? 'Transferencia'
      : String(tx.method || 'Transferencia').replace(/^\w/, (c) => c.toUpperCase())

  const rows = [
    [isIn ? 'Enviado por' : 'Pagado a', tx.clientName || tx.title || tx.desc || '-', 'user', '#6366f1', 'rgba(99, 102, 241, 0.12)'],
    ['Producto', tx.productName || 'Movimiento general', 'tag', '#1ab178', 'rgba(26, 177, 120, 0.12)'],
    ['Fecha y hora', formatDateTime(tx.date), 'calendar', '#0ea5e9', 'rgba(14, 165, 233, 0.12)'],
    ['Medio de pago', methodLabel, 'transfer', '#8b5cf6', 'rgba(139, 92, 246, 0.12)'],
    ['Concepto', tx.desc || tx.title || '-', 'doc', '#f59e0b', 'rgba(245, 158, 11, 0.14)'],
    ['Referencia', tx.reference || tx.id || '-', 'ticket', '#64748b', 'rgba(100, 116, 139, 0.12)'],
  ]

  let ry = detY + 98
  rows.forEach(([label, value, iconType, iconColor, iconBg], idx) => {
    if (idx > 0) {
      ctx.strokeStyle = '#e8edf5'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(104, ry - 12)
      ctx.lineTo(w - 104, ry - 12)
      ctx.stroke()
    }

    // Recuadro suave con ícono
    roundRect(104, ry + 8, 48, 48, 12)
    ctx.fillStyle = iconBg
    ctx.fill()
    drawReceiptIcon(ctx, iconType, 128, ry + 32, iconColor)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#64748b'
    ctx.font = `600 22px ${font}`
    ctx.fillText(label, 172, ry + 40)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#0b1220'
    ctx.font = `700 22px ${font}`
    const rawStr = String(value)
    const textVal = rawStr.length > 30 ? `${rawStr.slice(0, 29)}…` : rawStr
    ctx.fillText(textVal, w - 104, ry + 40)
    ry += 92
  })

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
