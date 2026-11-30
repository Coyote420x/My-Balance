import { useRef, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'
import { hexToHsb, hexToRgbObj, hsbToHex, rgbObjToHex } from '../lib/theme'

export default function ColorPickerModal({ title, hexValue, onChangeHex, onClose }) {
  const [hex, setHex] = useState(hexValue || '#5b5ce6')
  const [hsb, setHsb] = useState(() => hexToHsb(hexValue || '#5b5ce6'))
  const [rgb, setRgb] = useState(() => hexToRgbObj(hexValue || '#5b5ce6'))
  const [pickerTab, setPickerTab] = useState('hsb') // 'hsb' | 'rgb'
  const [copiedField, setCopiedField] = useState(null) // 'hex' | 'rgb' | null
  const wheelRef = useRef(null)
  const draggingRef = useRef(false)

  const handleCopy = async (field, text) => {
    vibrateSoft(8)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 1500)
  }

  const syncFromHex = (nextHex) => {
    setHex(nextHex)
    setHsb(hexToHsb(nextHex))
    setRgb(hexToRgbObj(nextHex))
    onChangeHex(nextHex)
  }

  const syncFromHsb = (nextHsb) => {
    const nextHex = hsbToHex(nextHsb)
    setHsb(nextHsb)
    setHex(nextHex)
    setRgb(hexToRgbObj(nextHex))
    onChangeHex(nextHex)
  }

  const syncFromRgb = (nextRgb) => {
    const nextHex = rgbObjToHex(nextRgb)
    setRgb(nextRgb)
    setHex(nextHex)
    setHsb(hexToHsb(nextHex))
    onChangeHex(nextHex)
  }

  const updateFromWheelPointer = (clientX, clientY) => {
    const el = wheelRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const radius = rect.width / 2
    const cx = rect.left + radius
    const cy = rect.top + radius
    const dx = clientX - cx
    const dy = clientY - cy
    const dist = Math.min(radius, Math.sqrt(dx * dx + dy * dy))
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
    const hue = Math.round((angleDeg + 90 + 360) % 360)
    const sat = Math.round((dist / radius) * 100)
    syncFromHsb({ h: hue, s: sat, b: hsb.b })
  }

  // Cursor position on wheel
  const angleRad = ((hsb.h - 90) * Math.PI) / 180
  const normR = (hsb.s / 100) * 50 // percentage from center
  const dotLeft = 50 + Math.cos(angleRad) * normR
  const dotTop = 50 + Math.sin(angleRad) * normR

  const pureHueHex = hsbToHex({ h: hsb.h, s: 100, b: 100 })

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div className="receipt-card" style={{ maxWidth: 370 }} onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="color-swatch-lg" style={{ background: hex }} />
            <div>
              <h3 className="card-title" style={{ fontSize: 15 }}>{title}</h3>
              <div className="muted" style={{ fontSize: 11 }}>
                {hex.toUpperCase()} · rgb({rgb.r}, {rgb.g}, {rgb.b})
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={(e) => suctionClose(e, onClose)}>
            Listo
          </button>
        </div>

        {/* Rueda cromática */}
        <div
          ref={wheelRef}
          className="color-wheel"
          style={{ filter: `brightness(${Math.max(18, hsb.b)}%)` }}
          onPointerDown={(e) => {
            draggingRef.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            updateFromWheelPointer(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return
            updateFromWheelPointer(e.clientX, e.clientY)
          }}
          onPointerUp={() => {
            draggingRef.current = false
          }}
        >
          <div className="color-wheel-sat" />
          <span
            className="color-wheel-dot"
            style={{
              left: `${dotLeft}%`,
              top: `${dotTop}%`,
              background: hex,
            }}
          />
        </div>

        {/* Selector HSB / RGB */}
        <div className="auth-tabs" style={{ marginTop: 14, marginBottom: 10 }}>
          <button
            type="button"
            className={`auth-tab ${pickerTab === 'hsb' ? 'active' : ''}`}
            onClick={() => setPickerTab('hsb')}
          >
            HSB Picker
          </button>
          <button
            type="button"
            className={`auth-tab ${pickerTab === 'rgb' ? 'active' : ''}`}
            onClick={() => setPickerTab('rgb')}
          >
            RGB Sliders
          </button>
        </div>

        {pickerTab === 'hsb' ? (
          <div className="slider-group">
            <div className="slider-row">
              <div className="row-between"><span className="muted">Matiz (H)</span><strong>{hsb.h}°</strong></div>
              <input
                type="range"
                min="0"
                max="360"
                value={hsb.h}
                onChange={(e) => syncFromHsb({ ...hsb, h: Number(e.target.value) })}
                className="range-slider"
                style={{
                  background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
                }}
              />
            </div>
            <div className="slider-row">
              <div className="row-between"><span className="muted">Saturación (S)</span><strong>{hsb.s}%</strong></div>
              <input
                type="range"
                min="0"
                max="100"
                value={hsb.s}
                onChange={(e) => syncFromHsb({ ...hsb, s: Number(e.target.value) })}
                className="range-slider"
                style={{
                  background: `linear-gradient(to right, #ffffff, ${pureHueHex})`,
                }}
              />
            </div>
            <div className="slider-row">
              <div className="row-between"><span className="muted">Brillo (B)</span><strong>{hsb.b}%</strong></div>
              <input
                type="range"
                min="0"
                max="100"
                value={hsb.b}
                onChange={(e) => syncFromHsb({ ...hsb, b: Number(e.target.value) })}
                className="range-slider"
                style={{
                  background: `linear-gradient(to right, #000000, ${pureHueHex})`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="slider-group">
            <div className="slider-row">
              <div className="row-between"><span className="muted">Rojo (R)</span><strong>{rgb.r}</strong></div>
              <input
                type="range"
                min="0"
                max="255"
                value={rgb.r}
                onChange={(e) => syncFromRgb({ ...rgb, r: Number(e.target.value) })}
                className="range-slider"
                style={{
                  background: `linear-gradient(to right, rgb(0,${rgb.g},${rgb.b}), rgb(255,${rgb.g},${rgb.b}))`,
                }}
              />
            </div>
            <div className="slider-row">
              <div className="row-between"><span className="muted">Verde (G)</span><strong>{rgb.g}</strong></div>
              <input
                type="range"
                min="0"
                max="255"
                value={rgb.g}
                onChange={(e) => syncFromRgb({ ...rgb, g: Number(e.target.value) })}
                className="range-slider"
                style={{
                  background: `linear-gradient(to right, rgb(${rgb.r},0,${rgb.b}), rgb(${rgb.r},255,${rgb.b}))`,
                }}
              />
            </div>
            <div className="slider-row">
              <div className="row-between"><span className="muted">Azul (B)</span><strong>{rgb.b}</strong></div>
              <input
                type="range"
                min="0"
                max="255"
                value={rgb.b}
                onChange={(e) => syncFromRgb({ ...rgb, b: Number(e.target.value) })}
                className="range-slider"
                style={{
                  background: `linear-gradient(to right, rgb(${rgb.r},${rgb.g},0), rgb(${rgb.r},${rgb.g},255))`,
                }}
              />
            </div>
          </div>
        )}

        <div style={{ marginTop: 10 }}>
          <label className="label" style={{ marginTop: 0 }}>Código HEX</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <input
              className="input"
              style={{ marginTop: 0, flex: 1 }}
              value={hex}
              onChange={(e) => {
                const v = e.target.value.trim()
                setHex(v)
                const norm = v.startsWith('#') ? v : `#${v}`
                if (/^#[0-9a-fA-F]{6}$/.test(norm)) syncFromHex(norm)
              }}
            />
            <button
              type="button"
              className="icon-pencil-btn"
              style={{ width: 38, height: 38, flexShrink: 0, color: copiedField === 'hex' ? 'var(--success-text)' : undefined }}
              title="Copiar código HEX"
              aria-label="Copiar código HEX"
              onClick={() => handleCopy('hex', hex.toUpperCase())}
            >
              {copiedField === 'hex' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 8 }}>
          <label className="label" style={{ marginTop: 0 }}>Código RGB</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <input
              className="input"
              style={{ marginTop: 0, flex: 1 }}
              value={`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`}
              onChange={(e) => {
                const match = e.target.value.match(/(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/)
                if (match) {
                  const r = Math.min(255, Math.max(0, Number(match[1])))
                  const g = Math.min(255, Math.max(0, Number(match[2])))
                  const b = Math.min(255, Math.max(0, Number(match[3])))
                  syncFromRgb({ r, g, b })
                }
              }}
            />
            <button
              type="button"
              className="icon-pencil-btn"
              style={{ width: 38, height: 38, flexShrink: 0, color: copiedField === 'rgb' ? 'var(--success-text)' : undefined }}
              title="Copiar código RGB"
              aria-label="Copiar código RGB"
              onClick={() => handleCopy('rgb', `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`)}
            >
              {copiedField === 'rgb' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
