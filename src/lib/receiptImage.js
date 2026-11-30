import { formatDateTime } from './scheduler'
import { formatCOP } from './storage'

export async function generateReceiptBlob(tx, companyName = 'My Balance') {
  const brandTitle = String(companyName || '').trim() || 'My Balance'
  const w = 760
  const h = 980
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  // Fondo blanco
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)

  // Cabecera superior
  ctx.fillStyle = '#111528'
  ctx.fillRect(0, 0, w, 150)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(brandTitle, w / 2, 72)

  ctx.fillStyle = '#a5b4fc'
  ctx.font = '600 18px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
  ctx.fillText('COMPROBANTE DE MOVIMIENTO', w / 2, 110)

  // Badge circular
  const isIn = tx.type === 'ingreso'
  ctx.beginPath()
  ctx.arc(w / 2, 225, 40, 0, Math.PI * 2)
  ctx.fillStyle = isIn ? '#ecfdf5' : '#fef2f2'
  ctx.fill()

  ctx.fillStyle = isIn ? '#065f46' : '#991b1b'
  ctx.font = 'bold 36px sans-serif'
  ctx.fillText(isIn ? '✓' : '↑', w / 2, 238)

  // Monto
  ctx.fillStyle = '#111827'
  ctx.font = '800 52px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
  ctx.fillText(`${isIn ? '+' : '-'}${formatCOP(tx.amount)}`, w / 2, 325)

  // Estado
  ctx.fillStyle = isIn ? '#065f46' : '#991b1b'
  ctx.font = '600 20px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
  ctx.fillText(isIn ? 'Ingreso aprobado' : 'Egreso registrado', w / 2, 365)

  // Línea divisoria
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(60, 405)
  ctx.lineTo(w - 60, 405)
  ctx.stroke()
  ctx.setLineDash([])

  const methodLabel =
    String(tx.method || '').toLowerCase() === 'cuenta'
      ? 'TRANSFERENCIA'
      : String(tx.method || 'TRANSFERENCIA').toUpperCase()

  const rows = [
    [isIn ? 'Enviado por' : 'Pagado a', tx.clientName || tx.title || tx.desc],
    ['Producto', tx.productName || 'Movimiento general'],
    ['Fecha y hora', formatDateTime(tx.date)],
    ['Medio', methodLabel],
    ['Concepto', tx.desc || tx.title || '-'],
    ['Referencia', tx.reference || tx.id || '-'],
  ]

  let y = 465
  for (const [label, value] of rows) {
    ctx.textAlign = 'left'
    ctx.fillStyle = '#6b7280'
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    ctx.fillText(label, 60, y)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#111827'
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
    const textVal = String(value).slice(0, 34)
    ctx.fillText(textVal, w - 60, y)
    y += 62
  }

  // Pie
  ctx.textAlign = 'center'
  ctx.fillStyle = '#9ca3af'
  ctx.font = '500 17px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
  ctx.fillText(`Comprobante oficial · ${brandTitle}`, w / 2, h - 42)

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
