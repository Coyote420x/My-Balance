import { formatDateTime } from './scheduler'
import { formatCOP } from './storage'

export async function generateReceiptBlob(tx, companyName = 'My Balance') {
  const brandTitle = String(companyName || '').trim() || 'My Balance'
  const w = 1080
  const h = 1380
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  const isIn = tx.type === 'ingreso'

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

  const drawCard = (x, y, rw, rh, r = 26, bg = '#ffffff') => {
    ctx.save()
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 10
    roundRect(x, y, rw, rh, r)
    ctx.fillStyle = bg
    ctx.fill()
    ctx.restore()
    roundRect(x, y, rw, rh, r)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // 1. Fondo general elegante
  ctx.fillStyle = '#f3f5fb'
  ctx.fillRect(0, 0, w, h)

  // 2. Cabecera ejecutiva con degradado y brillo ambiental
  const headerH = 260
  const hGrad = ctx.createLinearGradient(0, 0, w, headerH)
  hGrad.addColorStop(0, '#0f172a')
  hGrad.addColorStop(0.55, '#1e1b4b')
  hGrad.addColorStop(1, '#312e81')
  ctx.fillStyle = hGrad
  ctx.fillRect(0, 0, w, headerH)

  const glow = ctx.createRadialGradient(w - 140, 40, 20, w - 140, 40, 320)
  glow.addColorStop(0, isIn ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.32)')
  glow.addColorStop(1, 'rgba(99, 102, 241, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, headerH)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#a5b4fc'
  ctx.font = `700 18px ${font}`
  ctx.fillText('MY BALANCE  ·  COMPROBANTE OFICIAL', w / 2, 74)

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 44px ${font}`
  ctx.fillText(brandTitle, w / 2, 134)

  const refText = `Ref: ${tx.reference || tx.id || '-'}`
  ctx.font = `600 19px ${font}`
  const refW = ctx.measureText(refText).width + 42
  roundRect(w / 2 - refW / 2, 158, refW, 40, 20)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#e0e7ff'
  ctx.fillText(refText, w / 2, 185)

  // 3. Tarjeta Hero del Monto (solapando cabecera)
  drawCard(64, 226, w - 128, 310, 28, '#ffffff')

  // Círculo de estado con anillo suave
  const cx = w / 2
  const cy = 310
  ctx.beginPath()
  ctx.arc(cx, cy, 48, 0, Math.PI * 2)
  ctx.fillStyle = isIn ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, 36, 0, Math.PI * 2)
  ctx.fillStyle = isIn ? '#10b981' : '#ef4444'
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 36px ${font}`
  ctx.textAlign = 'center'
  ctx.fillText(isIn ? '✓' : '↑', cx, cy + 12)

  // Monto grande
  ctx.fillStyle = '#0f172a'
  ctx.font = `800 62px ${font}`
  ctx.fillText(`${isIn ? '+' : '-'}${formatCOP(tx.amount)}`, cx, 434)

  // Píldora de estado
  const statusText = isIn ? 'Ingreso aprobado' : 'Egreso registrado'
  ctx.font = `700 20px ${font}`
  const stW = ctx.measureText(statusText).width + 44
  roundRect(cx - stW / 2, 460, stW, 42, 21)
  ctx.fillStyle = isIn ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)'
  ctx.fill()
  ctx.fillStyle = isIn ? '#047857' : '#b91c1c'
  ctx.fillText(statusText, cx, 488)

  // 4. Tarjeta de Detalle del Movimiento
  const detY = 564
  drawCard(64, detY, w - 128, 690, 28, '#ffffff')

  ctx.textAlign = 'left'
  ctx.fillStyle = '#0f172a'
  ctx.font = `800 24px ${font}`
  ctx.fillText('Detalle de la transacción', 104, detY + 58)

  // Línea punteada decorativa
  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(104, detY + 84)
  ctx.lineTo(w - 104, detY + 84)
  ctx.stroke()
  ctx.setLineDash([])

  const methodLabel =
    String(tx.method || '').toLowerCase() === 'cuenta'
      ? 'Transferencia'
      : String(tx.method || 'Transferencia').replace(/^\w/, (c) => c.toUpperCase())

  const rows = [
    [isIn ? 'Enviado por' : 'Pagado a', tx.clientName || tx.title || tx.desc || '-', '#6366f1'],
    ['Producto', tx.productName || 'Movimiento general', '#10b981'],
    ['Fecha y hora', formatDateTime(tx.date), '#0ea5e9'],
    ['Medio de pago', methodLabel, '#8b5cf6'],
    ['Concepto', tx.desc || tx.title || '-', '#f59e0b'],
    ['Referencia', tx.reference || tx.id || '-', '#64748b'],
  ]

  let ry = detY + 114
  rows.forEach(([label, value, dotColor], idx) => {
    if (idx % 2 === 0) {
      roundRect(92, ry - 6, w - 184, 72, 16)
      ctx.fillStyle = '#f8fafc'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(120, ry + 30, 6, 0, Math.PI * 2)
    ctx.fillStyle = dotColor
    ctx.fill()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#64748b'
    ctx.font = `600 22px ${font}`
    ctx.fillText(label, 142, ry + 38)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#0f172a'
    ctx.font = `700 22px ${font}`
    const rawStr = String(value)
    const textVal = rawStr.length > 30 ? `${rawStr.slice(0, 29)}…` : rawStr
    ctx.fillText(textVal, w - 112, ry + 38)
    ry += 88
  })

  // 5. Pie de página
  ctx.textAlign = 'center'
  ctx.fillStyle = '#94a3b8'
  ctx.font = `600 18px ${font}`
  ctx.fillText(`Comprobante oficial generado con My Balance · ${brandTitle}`, w / 2, h - 52)

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
