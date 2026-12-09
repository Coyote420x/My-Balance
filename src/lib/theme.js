export const DEFAULT_THEME = {
  mode: 'light', // 'light' | 'dark' | 'auto'
  basicEnabled: false,
  presetId: null, // null | one of PRESET_THEMES ids
  premiumEnabled: false,
  premiumId: null, // null | one of PREMIUM_THEMES ids
  premiumBase: 'light', // 'light' | 'dark'
  customEnabled: false,
  color1: '#f5f6fa', // Fondo principal
  color2: '#ffffff', // Tarjetas y cuadros
  surfaceColor: '#f1f3f8', // Superficies suaves y bordes
  color3: '#5b5ce6', // Color principal y botones
  textColor: '#111827', // Títulos y textos principales
  mutedColor: '#6b7280', // Subtítulos y textos secundarios
  moneyColor: '#065f46', // Valores de dinero y ganancias
  alertColor: '#dc2626', // Egresos, eliminar y alertas
  sidebarColor: '#111528', // Barra lateral (PC)
}

export const PREMIUM_THEMES = [
  {
    id: 'atardecer-rubi',
    name: 'Atardecer Rubí',
    stops: ['#74276C', '#C53364', '#FD8263'],
    primary: '#C53364',
    primaryHover: '#A82652',
    sidebar: '#2A1228',
  },
  {
    id: 'nebulosa-violeta',
    name: 'Nebulosa Violeta',
    stops: ['#274B74', '#8233C5', '#E963FD'],
    primary: '#8233C5',
    primaryHover: '#6B24A8',
    sidebar: '#1B1433',
  },
  {
    id: 'aurora-solar',
    name: 'Aurora Solar',
    stops: ['#879AF2', '#D3208B', '#FDA000'],
    primary: '#D3208B',
    primaryHover: '#B41874',
    sidebar: '#26142B',
  },
  {
    id: 'oceano-mistico',
    name: 'Océano Místico',
    stops: ['#8929AD', '#436AAC', '#43B7B8'],
    primary: '#436AAC',
    primaryHover: '#35568F',
    sidebar: '#161D33',
  },
  {
    id: 'esmeralda-boreal',
    name: 'Esmeralda Boreal',
    stops: ['#276174', '#33C58E', '#63FD88'],
    primary: '#27A37A',
    primaryHover: '#1E8563',
    sidebar: '#11292C',
  },
  {
    id: 'brisa-tropical',
    name: 'Brisa Tropical',
    stops: ['#574BCD', '#2999AD', '#41E975'],
    primary: '#2999AD',
    primaryHover: '#207D8E',
    sidebar: '#142138',
  },
  {
    id: 'ciruela-velvet',
    name: 'Ciruela Velvet',
    stops: ['#363553', '#903775', '#E8458B'],
    primary: '#903775',
    primaryHover: '#772B60',
    sidebar: '#22182E',
  },
  {
    id: 'zafiro-electrico',
    name: 'Zafiro Eléctrico',
    stops: ['#5C2774', '#335CC5', '#637FFD'],
    primary: '#335CC5',
    primaryHover: '#2849A3',
    sidebar: '#161B38',
  },
  {
    id: 'ambar-citrico',
    name: 'Ámbar Cítrico',
    stops: ['#EA5A6F', '#DE791E', '#FCCF3A'],
    primary: '#DE791E',
    primaryHover: '#BE6414',
    sidebar: '#2E1B12',
  },
  {
    id: 'fucsia-coral',
    name: 'Fucsia Coral',
    stops: ['#F17B41', '#E05BA2', '#CD4BC9'],
    primary: '#E05BA2',
    primaryHover: '#C44589',
    sidebar: '#2D1628',
  },
]

export const PRESET_THEMES = [
  {
    id: 'girly',
    name: 'Girly',
    bg: '#f2c6d4',
    card: '#f9dbe5',
    surfaceSub: '#ebb2c5',
    border: '#df97b0',
    primary: '#b82962',
    primaryHover: '#991f50',
    primarySoft: '#e89cb8',
    text: '#3d0e22',
    muted: '#7d3452',
    sidebar: '#4a122a',
    sidebarHover: '#661b3b',
    topbarBg: 'rgba(242, 198, 212, 0.94)',
  },
  {
    id: 'rosado',
    name: 'Rosa Pétalo',
    bg: '#fcf7f9',
    card: '#ffffff',
    surfaceSub: '#f8eef2',
    border: '#f0dde5',
    primary: '#c24d78',
    primaryHover: '#a83b64',
    primarySoft: '#fce9f0',
    text: '#291720',
    muted: '#7c5e6b',
    sidebar: '#321824',
    sidebarHover: '#472334',
    topbarBg: 'rgba(252, 247, 249, 0.92)',
  },
  {
    id: 'rojo',
    name: 'Rojo Carmín',
    bg: '#fbf7f7',
    card: '#ffffff',
    surfaceSub: '#f7eeee',
    border: '#eedcdc',
    primary: '#b8323c',
    primaryHover: '#99262f',
    primarySoft: '#fdebec',
    text: '#261617',
    muted: '#7a5e60',
    sidebar: '#2f1417',
    sidebarHover: '#451e23',
    topbarBg: 'rgba(251, 247, 247, 0.92)',
  },
  {
    id: 'verde',
    name: 'Verde Esmeralda',
    bg: '#f4f9f6',
    card: '#ffffff',
    surfaceSub: '#eaf4ee',
    border: '#d6e9de',
    primary: '#1f7a5c',
    primaryHover: '#176249',
    primarySoft: '#e3f5ee',
    text: '#13261f',
    muted: '#557166',
    sidebar: '#122a22',
    sidebarHover: '#1c3e32',
    topbarBg: 'rgba(244, 249, 246, 0.92)',
  },
  {
    id: 'azul',
    name: 'Azul Zafiro',
    bg: '#f4f7fc',
    card: '#ffffff',
    surfaceSub: '#ebf1fa',
    border: '#d7e3f4',
    primary: '#2563ab',
    primaryHover: '#1c4f8c',
    primarySoft: '#e6f0fc',
    text: '#131f33',
    muted: '#576984',
    sidebar: '#122038',
    sidebarHover: '#1d3152',
    topbarBg: 'rgba(244, 247, 252, 0.92)',
  },
  {
    id: 'amarillo',
    name: 'Ámbar Dorado',
    bg: '#fcfaf2',
    card: '#ffffff',
    surfaceSub: '#f7f2e1',
    border: '#ece2c4',
    primary: '#b57f14',
    primaryHover: '#96670c',
    primarySoft: '#fbf3dc',
    text: '#292111',
    muted: '#786b4f',
    sidebar: '#2d2412',
    sidebarHover: '#42351b',
    topbarBg: 'rgba(252, 250, 242, 0.92)',
  },
  {
    id: 'turquesa',
    name: 'Turquesa Marino',
    bg: '#f2f9f9',
    card: '#ffffff',
    surfaceSub: '#e6f4f4',
    border: '#cfe8e8',
    primary: '#0f7e84',
    primaryHover: '#0b656a',
    primarySoft: '#dff4f5',
    text: '#102628',
    muted: '#527174',
    sidebar: '#0f292c',
    sidebarHover: '#183d42',
    topbarBg: 'rgba(242, 249, 249, 0.92)',
  },
  {
    id: 'morado',
    name: 'Morado Amatista',
    bg: '#f8f5fc',
    card: '#ffffff',
    surfaceSub: '#f1eaf9',
    border: '#e3d7f2',
    primary: '#6f42b5',
    primaryHover: '#5a3299',
    primarySoft: '#efe7fb',
    text: '#1e162c',
    muted: '#6b5d82',
    sidebar: '#231738',
    sidebarHover: '#342352',
    topbarBg: 'rgba(248, 245, 252, 0.92)',
  },
  {
    id: 'naranjado',
    name: 'Terracota Suave',
    bg: '#fcf7f3',
    card: '#ffffff',
    surfaceSub: '#f7ede6',
    border: '#eddcd0',
    primary: '#c95d28',
    primaryHover: '#a84a1c',
    primarySoft: '#fceee6',
    text: '#2b1a12',
    muted: '#7d6255',
    sidebar: '#311c13',
    sidebarHover: '#47291c',
    topbarBg: 'rgba(252, 247, 243, 0.92)',
  },
  {
    id: 'marron',
    name: 'Café Espresso',
    bg: '#f9f6f2',
    card: '#ffffff',
    surfaceSub: '#f1ebe4',
    border: '#e3d8cc',
    primary: '#7a5238',
    primaryHover: '#613f29',
    primarySoft: '#f2e8e1',
    text: '#261c15',
    muted: '#736256',
    sidebar: '#2b1e16',
    sidebarHover: '#3f2d21',
    topbarBg: 'rgba(249, 246, 242, 0.92)',
  },
  {
    id: 'beige',
    name: 'Arena Elegante',
    bg: '#faf7f0',
    card: '#fffefb',
    surfaceSub: '#f3ede0',
    border: '#e5dcc8',
    primary: '#9c8256',
    primaryHover: '#806941',
    primarySoft: '#f4eee2',
    text: '#2b251c',
    muted: '#776e5e',
    sidebar: '#312a20',
    sidebarHover: '#463d2f',
    topbarBg: 'rgba(250, 247, 240, 0.92)',
  },
  {
    id: 'lila',
    name: 'Lila Lavanda',
    bg: '#f9f7fd',
    card: '#ffffff',
    surfaceSub: '#f2eefb',
    border: '#e4dcf5',
    primary: '#8563c7',
    primaryHover: '#6d4bb0',
    primarySoft: '#f1ebfc',
    text: '#221b30',
    muted: '#6f6585',
    sidebar: '#271f3b',
    sidebarHover: '#392e54',
    topbarBg: 'rgba(249, 247, 253, 0.92)',
  },
  {
    id: 'borgona',
    name: 'Vino Borgoña',
    bg: '#faf5f7',
    card: '#ffffff',
    surfaceSub: '#f4e9ed',
    border: '#e7d4db',
    primary: '#822040',
    primaryHover: '#681732',
    primarySoft: '#f8e7ed',
    text: '#27131a',
    muted: '#765863',
    sidebar: '#2e121c',
    sidebarHover: '#441c2a',
    topbarBg: 'rgba(250, 245, 247, 0.92)',
  },
  {
    id: 'indigo',
    name: 'Índigo Real',
    bg: '#f4f5fb',
    card: '#ffffff',
    surfaceSub: '#eaedf9',
    border: '#d7dcf2',
    primary: '#3e46b5',
    primaryHover: '#303799',
    primarySoft: '#e8eafc',
    text: '#151830',
    muted: '#5c6182',
    sidebar: '#161a3b',
    sidebarHover: '#222857',
    topbarBg: 'rgba(244, 245, 251, 0.92)',
  },
]

export function hexToRgbObj(hex) {
  const clean = String(hex || '').replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 91, g: 92, b: 230 }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

export function rgbObjToHex({ r, g, b }) {
  const clamp = (n) => Math.min(255, Math.max(0, Math.round(Number(n) || 0)))
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  )
}

export function hexToHsb(hex) {
  const { r: r255, g: g255, b: b255 } = hexToRgbObj(hex)
  const r = r255 / 255
  const g = g255 / 255
  const b = b255 / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60
    else if (max === g) h = ((b - r) / d + 2) * 60
    else h = ((r - g) / d + 4) * 60
  }
  const s = max === 0 ? 0 : (d / max) * 100
  const v = max * 100
  return { h: Math.round(h), s: Math.round(s), b: Math.round(v) }
}

export function hsbToHex({ h, s, b }) {
  const hue = ((Number(h) % 360) + 360) % 360
  const sat = Math.min(100, Math.max(0, Number(s))) / 100
  const val = Math.min(100, Math.max(0, Number(b))) / 100
  const c = val * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = val - c
  let r = 0
  let g = 0
  let bl = 0
  if (hue < 60) {
    r = c; g = x; bl = 0
  } else if (hue < 120) {
    r = x; g = c; bl = 0
  } else if (hue < 180) {
    r = 0; g = c; bl = x
  } else if (hue < 240) {
    r = 0; g = x; bl = c
  } else if (hue < 300) {
    r = x; g = 0; bl = c
  } else {
    r = c; g = 0; bl = x
  }
  return rgbObjToHex({
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (bl + m) * 255,
  })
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

  const setLightSemantic = () => {
    root.style.setProperty('--success-soft', '#ecfdf5')
    root.style.setProperty('--success-text', '#065f46')
    root.style.setProperty('--warning-soft', '#fffbeb')
    root.style.setProperty('--warning-text', '#92400e')
    root.style.setProperty('--danger-soft', '#fef2f2')
    root.style.setProperty('--danger-text', '#991b1b')
    root.style.setProperty('--fab-surface', 'rgba(255, 255, 255, 0.95)')
    root.style.setProperty('--fab-icon', '#4b5563')
    root.style.setProperty('--fab-inset', 'rgba(255, 255, 255, 0.85)')
  }

  const setDarkSemantic = () => {
    root.style.setProperty('--success-soft', 'rgba(16, 185, 129, 0.16)')
    root.style.setProperty('--success-text', '#34d399')
    root.style.setProperty('--warning-soft', 'rgba(245, 158, 11, 0.16)')
    root.style.setProperty('--warning-text', '#fbbf24')
    root.style.setProperty('--danger-soft', 'rgba(239, 68, 68, 0.16)')
    root.style.setProperty('--danger-text', '#f87171')
    root.style.setProperty('--fab-surface', 'rgba(20, 26, 44, 0.94)')
    root.style.setProperty('--fab-icon', '#cbd5e1')
    root.style.setProperty('--fab-inset', 'rgba(255, 255, 255, 0.08)')
  }

  const activePremium =
    cfg.premiumEnabled && cfg.premiumId
      ? PREMIUM_THEMES.find((p) => p.id === cfg.premiumId)
      : null

  if (activePremium) {
    const grad = `linear-gradient(135deg, ${activePremium.stops[0]} 0%, ${activePremium.stops[1]} 52%, ${activePremium.stops[2]} 100%)`
    const primaryRgb = hexToRgbString(activePremium.primary)
    const isDarkBase = cfg.premiumBase === 'dark'

    root.setAttribute('data-premium', 'true')
    root.style.setProperty('--primary', activePremium.primary)
    root.style.setProperty('--primary-hover', activePremium.primaryHover)
    root.style.setProperty('--primary-rgb', primaryRgb)
    root.style.setProperty('--primary-gradient', grad)
    root.style.setProperty('--primary-soft', `rgba(${primaryRgb}, ${isDarkBase ? '0.20' : '0.12'})`)
    root.style.setProperty('--sidebar', activePremium.sidebar)
    root.style.setProperty('--sidebar-hover', `rgba(${primaryRgb}, 0.24)`)
    root.style.setProperty('--success', '#10b981')
    root.style.setProperty('--danger', '#ef4444')

    if (isDarkBase) {
      root.style.setProperty('--bg', '#0b0e18')
      root.style.setProperty('--card', '#131828')
      root.style.setProperty('--surface-sub', '#1b2236')
      root.style.setProperty('--border', '#26304a')
      root.style.setProperty('--text', '#f5f7ff')
      root.style.setProperty('--muted', '#9aa6c2')
      root.style.setProperty('--topbar-bg', 'rgba(11, 14, 24, 0.92)')
      root.style.setProperty('--money-color', '#f5f7ff')
      setDarkSemantic()
    } else {
      root.style.setProperty('--bg', '#f7f8fc')
      root.style.setProperty('--card', '#ffffff')
      root.style.setProperty('--surface-sub', 'color-mix(in srgb, var(--card) 94%, var(--primary) 6%)')
      root.style.setProperty('--border', '#e4e7f2')
      root.style.setProperty('--text', '#141726')
      root.style.setProperty('--muted', '#646b82')
      root.style.setProperty('--topbar-bg', 'rgba(247, 248, 252, 0.92)')
      root.style.setProperty('--money-color', '#141726')
      setLightSemantic()
    }
    return
  }

  root.removeAttribute('data-premium')

  if (cfg.customEnabled) {
    const bgDark = isColorDark(cfg.color1)
    const cardDark = isColorDark(cfg.color2)
    const primaryRgb = hexToRgbString(cfg.color3)
    const moneyRgb = hexToRgbString(cfg.moneyColor || '#065f46')
    const alertRgb = hexToRgbString(cfg.alertColor || '#dc2626')
    const surfaceHex = cfg.surfaceColor || (cardDark ? '#181c2e' : '#f1f3f8')
    const textHex = cfg.textColor || (cardDark ? '#f3f4f6' : '#111827')
    const mutedHex = cfg.mutedColor || (cardDark ? '#9ca3af' : '#6b7280')
    const moneyHex = cfg.moneyColor || '#065f46'
    const alertHex = cfg.alertColor || '#dc2626'
    const sidebarHex = cfg.sidebarColor || '#111528'

    root.style.setProperty('--bg', cfg.color1)
    root.style.setProperty('--card', cfg.color2)
    root.style.setProperty('--primary', cfg.color3)
    root.style.setProperty('--primary-hover', cfg.color3)
    root.style.setProperty('--primary-rgb', primaryRgb)
    root.style.setProperty('--primary-gradient', cfg.color3)
    root.style.setProperty('--primary-soft', `rgba(${primaryRgb}, 0.14)`)
    root.style.setProperty('--text', textHex)
    root.style.setProperty('--muted', mutedHex)
    root.style.setProperty('--border', surfaceHex)
    root.style.setProperty('--topbar-bg', cfg.color1)
    root.style.setProperty('--surface-sub', 'color-mix(in srgb, var(--card) 93%, var(--primary) 7%)')
    root.style.setProperty('--sidebar', sidebarHex)
    root.style.setProperty('--sidebar-hover', `rgba(${primaryRgb}, 0.22)`)
    root.style.setProperty('--money-color', moneyHex)
    root.style.setProperty('--success', moneyHex)
    root.style.setProperty('--success-text', moneyHex)
    root.style.setProperty('--success-soft', `rgba(${moneyRgb}, 0.14)`)
    root.style.setProperty('--danger', alertHex)
    root.style.setProperty('--danger-text', alertHex)
    root.style.setProperty('--danger-soft', `rgba(${alertRgb}, 0.14)`)
    root.style.setProperty('--warning-soft', cardDark || bgDark ? 'rgba(245, 158, 11, 0.16)' : '#fffbeb')
    root.style.setProperty('--warning-text', cardDark || bgDark ? '#fbbf24' : '#92400e')
    root.style.setProperty('--fab-surface', cfg.color2)
    root.style.setProperty('--fab-icon', mutedHex)
    root.style.setProperty('--fab-inset', cardDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.85)')
    return
  }

  const activePreset =
    (cfg.basicEnabled || cfg.presetId) && cfg.presetId
      ? PRESET_THEMES.find((p) => p.id === cfg.presetId)
      : null

  if (activePreset) {
    root.style.setProperty('--bg', activePreset.bg)
    root.style.setProperty('--card', activePreset.card)
    root.style.setProperty('--primary', activePreset.primary)
    root.style.setProperty('--primary-hover', activePreset.primaryHover)
    root.style.setProperty('--primary-rgb', hexToRgbString(activePreset.primary))
    root.style.setProperty('--primary-gradient', activePreset.primary)
    root.style.setProperty('--primary-soft', activePreset.primarySoft)
    root.style.setProperty('--text', activePreset.text)
    root.style.setProperty('--muted', activePreset.muted)
    root.style.setProperty('--border', activePreset.border)
    root.style.setProperty('--topbar-bg', activePreset.topbarBg)
    root.style.setProperty('--surface-sub', 'color-mix(in srgb, var(--card) 93%, var(--primary) 7%)')
    root.style.setProperty('--sidebar', activePreset.sidebar)
    root.style.setProperty('--sidebar-hover', activePreset.sidebarHover)
    root.style.setProperty('--money-color', activePreset.text)
    root.style.setProperty('--success', '#10b981')
    root.style.setProperty('--danger', '#ef4444')
    setLightSemantic()
    return
  }

  if (useDark) {
    root.style.setProperty('--bg', '#0b0f1a')
    root.style.setProperty('--card', '#131929')
    root.style.setProperty('--primary', '#7c83ff')
    root.style.setProperty('--primary-hover', '#676ef2')
    root.style.setProperty('--primary-rgb', '124, 131, 255')
    root.style.setProperty('--primary-gradient', '#7c83ff')
    root.style.setProperty('--primary-soft', 'rgba(124, 131, 255, 0.16)')
    root.style.setProperty('--text', '#f3f6fc')
    root.style.setProperty('--muted', '#94a3b8')
    root.style.setProperty('--border', '#25304a')
    root.style.setProperty('--topbar-bg', 'rgba(11, 15, 26, 0.92)')
    root.style.setProperty('--surface-sub', '#1a2236')
    root.style.setProperty('--sidebar', '#090c15')
    root.style.setProperty('--sidebar-hover', '#171f33')
    root.style.setProperty('--money-color', '#f3f6fc')
    root.style.setProperty('--success', '#10b981')
    root.style.setProperty('--danger', '#ef4444')
    setDarkSemantic()
  } else {
    root.style.setProperty('--bg', '#f5f6fa')
    root.style.setProperty('--card', '#ffffff')
    root.style.setProperty('--primary', '#5b5ce6')
    root.style.setProperty('--primary-hover', '#4a4bd4')
    root.style.setProperty('--primary-rgb', '91, 92, 230')
    root.style.setProperty('--primary-gradient', '#5b5ce6')
    root.style.setProperty('--primary-soft', '#eef0ff')
    root.style.setProperty('--text', '#111827')
    root.style.setProperty('--muted', '#6b7280')
    root.style.setProperty('--border', '#e5e7eb')
    root.style.setProperty('--topbar-bg', 'rgba(245, 246, 250, 0.92)')
    root.style.setProperty('--surface-sub', '#f9fafb')
    root.style.setProperty('--sidebar', '#111528')
    root.style.setProperty('--sidebar-hover', '#1d2340')
    root.style.setProperty('--money-color', '#111827')
    root.style.setProperty('--success', '#10b981')
    root.style.setProperty('--danger', '#ef4444')
    setLightSemantic()
  }
}
