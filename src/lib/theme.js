export const DEFAULT_THEME = {
  mode: 'auto', // 'light' | 'dark' | 'auto'
  customEnabled: false,
  color1: '#f5f6fa', // Color base / fondo
  color2: '#ffffff', // Tarjetas y cuadros
  color3: '#5b5ce6', // Barras y botones
}

export function hexToRgbString(hex) {
  const clean = String(hex || '').replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '245, 246, 250'
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `${r}, ${g}, ${b}`
}

export function rgbStringToHex(rgbStr) {
  const parts = String(rgbStr || '')
    .replace(/[^\d,]/g, '')
    .split(',')
    .map((n) => Math.min(255, Math.max(0, parseInt(n.trim(), 10))))
    .filter((n) => !Number.isNaN(n))
  if (parts.length !== 3) return null
  return (
    '#' +
    parts
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  )
}

function isColorDark(hex) {
  const clean = String(hex || '').replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance < 0.5
}

export function applyThemeToDocument(themeConfig) {
  const cfg = { ...DEFAULT_THEME, ...(themeConfig || {}) }
  const root = document.documentElement
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches

  const useDark =
    cfg.mode === 'dark' || (cfg.mode === 'auto' && prefersDark)

  if (cfg.customEnabled) {
    const bgDark = isColorDark(cfg.color1)
    const cardDark = isColorDark(cfg.color2)
    root.style.setProperty('--bg', cfg.color1)
    root.style.setProperty('--card', cfg.color2)
    root.style.setProperty('--primary', cfg.color3)
    root.style.setProperty('--primary-hover', cfg.color3)
    root.style.setProperty('--text', cardDark ? '#f3f4f6' : '#111827')
    root.style.setProperty('--muted', cardDark ? '#9ca3af' : '#6b7280')
    root.style.setProperty('--border', cardDark || bgDark ? '#2d3348' : '#e5e7eb')
    root.style.setProperty('--topbar-bg', cfg.color1)
    root.style.setProperty('--surface-sub', cardDark ? '#181c2e' : '#f9fafb')
    return
  }

  if (useDark) {
    root.style.setProperty('--bg', '#0d101d')
    root.style.setProperty('--card', '#161b2e')
    root.style.setProperty('--primary', '#7072f5')
    root.style.setProperty('--primary-hover', '#5b5ce6')
    root.style.setProperty('--text', '#f3f4f6')
    root.style.setProperty('--muted', '#9ca3af')
    root.style.setProperty('--border', '#262d47')
    root.style.setProperty('--topbar-bg', 'rgba(13, 16, 29, 0.92)')
    root.style.setProperty('--surface-sub', '#1e243c')
  } else {
    root.style.setProperty('--bg', '#f5f6fa')
    root.style.setProperty('--card', '#ffffff')
    root.style.setProperty('--primary', '#5b5ce6')
    root.style.setProperty('--primary-hover', '#4a4bd4')
    root.style.setProperty('--text', '#111827')
    root.style.setProperty('--muted', '#6b7280')
    root.style.setProperty('--border', '#e5e7eb')
    root.style.setProperty('--topbar-bg', 'rgba(245, 246, 250, 0.92)')
    root.style.setProperty('--surface-sub', '#f9fafb')
  }
}
