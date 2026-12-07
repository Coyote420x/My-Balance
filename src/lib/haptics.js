let lastVibrateAt = 0

export function vibrateSoft(durationMs = 8) {
  try {
    const now = Date.now()
    if (now - lastVibrateAt < 50) return
    lastVibrateAt = now
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(durationMs)
    }
  } catch {
    // Ignorar en dispositivos que no soportan vibración web
  }
}

export function initButtonHaptics() {
  if (typeof window === 'undefined' || window.__myBalanceHapticsBound) return
  window.__myBalanceHapticsBound = true
  window.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target
      if (!target || typeof target.closest !== 'function') return
      const btn = target.closest('button, [role="button"]')
      if (btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
        vibrateSoft(8)
      }
    },
    { passive: true, capture: true }
  )
}

export function generateCustomReference(productName = 'MOV') {
  const cleanPrefix = String(productName || 'MOV')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X')

  const tsTail = String(Date.now()).slice(-3)
  const randTwo = String(Math.floor(10 + Math.random() * 90))
  return `${cleanPrefix}-${tsTail}${randTwo}`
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
