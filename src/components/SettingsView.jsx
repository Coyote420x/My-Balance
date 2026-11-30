import { useEffect, useState } from 'react'
import { saveOfflineAccount } from '../lib/offlineAuth'
import { supabase } from '../lib/supabase'
import { DEFAULT_THEME, hexToRgbString, PRESET_THEMES, rgbStringToHex } from '../lib/theme'
import ColorPickerModal from './ColorPickerModal'

function ColorRow({ label, hint, hexValue, onChangeHex, onOpenPicker }) {
  const [rgbInput, setRgbInput] = useState(hexToRgbString(hexValue))
  const [hexInput, setHexInput] = useState(hexValue)

  useEffect(() => {
    setHexInput(hexValue)
    setRgbInput(hexToRgbString(hexValue))
  }, [hexValue])

  const handleHexText = (val) => {
    setHexInput(val)
    const normalized = val.startsWith('#') ? val : `#${val}`
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setRgbInput(hexToRgbString(normalized))
      onChangeHex(normalized)
    }
  }

  const handleRgbText = (val) => {
    setRgbInput(val)
    const parsedHex = rgbStringToHex(val)
    if (parsedHex) {
      setHexInput(parsedHex)
      onChangeHex(parsedHex)
    }
  }

  return (
    <div className="color-row">
      <div className="row-between" style={{ marginBottom: 8 }}>
        <div>
          <strong style={{ fontSize: 13 }}>{label}</strong>
          <div className="muted" style={{ fontSize: 11 }}>{hint}</div>
        </div>
        <button
          type="button"
          className="color-swatch-btn"
          style={{ background: /^#[0-9a-fA-F]{6}$/.test(hexValue) ? hexValue : '#5b5ce6' }}
          onClick={onOpenPicker}
          aria-label={`Elegir ${label}`}
        />
      </div>
      <div className="grid-2">
        <div>
          <label className="label" style={{ marginTop: 0 }}>HEX</label>
          <input
            className="input"
            value={hexInput}
            onChange={(e) => handleHexText(e.target.value)}
          />
        </div>
        <div>
          <label className="label" style={{ marginTop: 0 }}>RGB</label>
          <input
            className="input"
            value={rgbInput}
            onChange={(e) => handleRgbText(e.target.value)}
          />
        </div>
      </div>
    </div>
  )
}

export default function SettingsView({
  user,
  theme,
  onChangeTheme,
  onSignOut,
  notify,
  onOpenPermissions,
  onResetAccount,
}) {
  const cfg = { ...DEFAULT_THEME, ...(theme || {}) }
  const [activeColorKey, setActiveColorKey] = useState(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)
  const meta = user?.user_metadata || {}

  const updateTheme = (patch) => {
    onChangeTheme({ ...cfg, ...patch })
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (newPwd.length < 6) {
      notify('La contraseña debe tener mínimo 6 caracteres')
      return
    }
    if (newPwd !== confirmPwd) {
      notify('Las contraseñas no coinciden')
      return
    }
    setSavingPwd(true)
    if (user?.isOffline || !navigator.onLine) {
      saveOfflineAccount({
        id: user.id,
        email: user.email,
        password: newPwd,
        metadata: user.user_metadata,
      })
      notify('Contraseña actualizada en este dispositivo')
      setNewPwd('')
      setConfirmPwd('')
      setSavingPwd(false)
      return
    }
    const { error } = await supabase.auth.updateUser({ password: newPwd })
    if (error) {
      notify(error.message)
    } else {
      saveOfflineAccount({
        id: user.id,
        email: user.email,
        password: newPwd,
        metadata: user.user_metadata,
      })
      notify('Contraseña actualizada correctamente')
      setNewPwd('')
      setConfirmPwd('')
    }
    setSavingPwd(false)
  }

  return (
    <>
      <div className="card">
        <h3 className="card-title">Temas</h3>
        <div className="card-sub">Elige la apariencia de My Balance</div>

        <div className="theme-modes">
          {[
            { id: 'light', label: 'Claro' },
            { id: 'dark', label: 'Oscuro' },
            { id: 'auto', label: 'Automático' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className={`btn ${!cfg.customEnabled && !cfg.presetId && cfg.mode === m.id ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => updateTheme({ mode: m.id, presetId: null, customEnabled: false })}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <strong style={{ fontSize: 13 }}>Temas básicos</strong>
          <div className="muted" style={{ fontSize: 11, marginBottom: 10 }}>
            Paletas elegantes diseñadas para adaptar la app a la identidad de tu empresa
          </div>
          <div className="preset-theme-grid">
            {PRESET_THEMES.map((preset) => {
              const isSelected = !cfg.customEnabled && cfg.presetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-theme-card ${isSelected ? 'active' : ''}`}
                  style={{
                    borderColor: isSelected ? preset.primary : 'transparent',
                  }}
                  onClick={() => updateTheme({ presetId: preset.id, customEnabled: false })}
                >
                  <div className="preset-diagonal-box" aria-hidden="true">
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
                      <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
                      <polygon points="0,0 61,0 37,100 0,100" fill={preset.primary} />
                      <polygon points="64.5,0 84.5,0 60.5,100 40.5,100" fill={preset.sidebar} />
                      <polygon points="88,0 100,0 100,100 64,100" fill={preset.primarySoft} />
                    </svg>
                  </div>
                  <span className="preset-theme-name">{preset.name}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="row-between" style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <div>
            <strong style={{ fontSize: 13 }}>Colores personalizados (Custom)</strong>
            <div className="muted" style={{ fontSize: 11 }}>Activa para editar fondo, tarjetas y barras</div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={Boolean(cfg.customEnabled)}
              onChange={(e) => updateTheme({ customEnabled: e.target.checked, presetId: e.target.checked ? null : cfg.presetId })}
            />
            <span className="switch-slider" />
          </label>
        </div>

        {cfg.customEnabled && (
          <div style={{ marginTop: 12 }}>
            <ColorRow
              label="Color 1 · Base / Fondo"
              hint="Fondo general de la aplicación"
              hexValue={cfg.color1}
              onChangeHex={(v) => updateTheme({ color1: v })}
              onOpenPicker={() => setActiveColorKey('color1')}
            />
            <ColorRow
              label="Color 2 · Tarjetas y cuadros"
              hint="Fondo de las tarjetas y paneles"
              hexValue={cfg.color2}
              onChangeHex={(v) => updateTheme({ color2: v })}
              onOpenPicker={() => setActiveColorKey('color2')}
            />
            <ColorRow
              label="Color 3 · Barras y botones"
              hint="Color de botones, barras de progreso y acentos"
              hexValue={cfg.color3}
              onChangeHex={(v) => updateTheme({ color3: v })}
              onOpenPicker={() => setActiveColorKey('color3')}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: 6 }}
              onClick={() => updateTheme(DEFAULT_THEME)}
            >
              Restaurar colores por defecto
            </button>
          </div>
        )}

        {activeColorKey && (
          <ColorPickerModal
            title={
              activeColorKey === 'color1'
                ? 'Color 1 · Base / Fondo'
                : activeColorKey === 'color2'
                ? 'Color 2 · Tarjetas'
                : 'Color 3 · Barras y botones'
            }
            hexValue={cfg[activeColorKey]}
            onChangeHex={(v) => updateTheme({ [activeColorKey]: v })}
            onClose={() => setActiveColorKey(null)}
          />
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Seguridad</h3>
        <div className="card-sub">Cuenta vinculada y cambio de contraseña</div>

        <div style={{ marginTop: 10, fontSize: 13 }} className="muted">
          <div><strong>Usuario:</strong> {meta.username ? `@${meta.username}` : '-'}</div>
          <div><strong>Correo:</strong> {user?.email || '-'}</div>
          <div><strong>Teléfono:</strong> {meta.phone_number || user?.phone || '-'}</div>
        </div>

        <form onSubmit={handleChangePassword} style={{ marginTop: 12 }}>
          <label className="label">Nueva contraseña</label>
          <div className="pwd-wrap">
            <input
              className="input"
              type={showPwd ? 'text' : 'password'}
              minLength={6}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              required
            />
            <button type="button" className="pwd-eye" onClick={() => setShowPwd((s) => !s)} aria-label="Mostrar contraseña">
              {showPwd ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          <label className="label">Confirmar contraseña</label>
          <input
            className="input"
            type={showPwd ? 'text' : 'password'}
            minLength={6}
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            required
          />

          <button className="btn btn-primary" style={{ width: '100%', marginTop: 12 }} disabled={savingPwd} type="submit">
            {savingPwd ? 'Guardando...' : 'Actualizar contraseña'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 className="card-title">Permisos, Cuenta y Sesión</h3>
        <div className="card-sub">Notificaciones, restablecimiento de datos y sesión</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <button type="button" className="btn btn-outline" onClick={onOpenPermissions}>
            Revisar permisos
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ color: 'var(--warning-text)', borderColor: 'rgba(245, 158, 11, 0.4)' }}
            onClick={() => setShowResetConfirm(true)}
          >
            Restablecer cuenta
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ color: 'var(--danger)' }}
            onClick={onSignOut}
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {showResetConfirm && (
        <div className="modal-backdrop" onClick={() => setShowResetConfirm(false)}>
          <div className="receipt-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ color: 'var(--danger-text)' }}>
              ¿Estás seguro de restablecer tu cuenta?
            </h3>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
              Si continúas, tu cuenta quedará completamente en <strong>0</strong>: se eliminarán todos los pedidos, el historial de movimientos financieros, los insumos del inventario y los productos creados en todos los paneles.
            </p>
            <div className="row-between" style={{ marginTop: 16, gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={() => setShowResetConfirm(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, background: 'var(--danger)' }}
                onClick={() => {
                  setShowResetConfirm(false)
                  onResetAccount?.()
                }}
              >
                Sí, restablecer en 0
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
