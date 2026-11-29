export function vibrateSoft(durationMs = 8) {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(durationMs)
    }
  } catch {
    // Ignorar en dispositivos que no soportan vibración web
  }
}

export function generateCustomReference(productName = 'MOV') {
  const cleanPrefix = String(productName || 'MOV')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X')

  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  return `${cleanPrefix}-${y}${m}${d}-${hh}${mm}`
}

export function formatThousands(rawValue) {
  const digits = String(rawValue ?? '').replace(/\D/g, '')
  if (!digits) return ''
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function parseThousands(formattedValue) {
  const digits = String(formattedValue ?? '').replace(/\D/g, '')
  return digits ? Number(digits) : 0
}
