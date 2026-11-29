export function vibrateSoft(durationMs = 8) {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(durationMs)
    }
  } catch {
    // Ignorar en dispositivos que no soportan vibración web
  }
}

export function generateCustomReference() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `MB-${y}${m}${d}-${rand}`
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
