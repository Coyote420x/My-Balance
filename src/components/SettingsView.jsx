import { lazy, Suspense, useEffect, useState } from 'react'
import {
  getAppLockConfig,
  isBiometricSupported,
  registerBiometricLock,
  saveAppLockConfig,
  verifyAppLockPin,
  verifyBiometricLock,
} from '../lib/appLock'
import { saveOfflineAccount } from '../lib/offlineAuth'
import { supabase } from '../lib/supabase'
import { DEFAULT_THEME, hexToRgbString, PREMIUM_THEMES, PRESET_THEMES, rgbStringToHex } from '../lib/theme'
import { suctionClose } from '../lib/modalSuction'
import ProLockedWrap from './ProLockedWrap'
import StorageDataSection from './StorageDataSection'

const ColorPickerModal = lazy(() => import('./ColorPickerModal'))

const CUSTOM_COLOR_GROUPS = [
  {
    key: 'color1',
    label: 'Fondo principal',
    hint: 'Fondo general de toda la aplicación y barra superior',
  },
  {
    key: 'color2',
    label: 'Tarjetas y cuadros',
    hint: 'Fondo de tarjetas, ventanas emergentes, casillas y menú flotante',
  },
  {
    key: 'surfaceColor',
    label: 'Superficies suaves y bordes',
    hint: 'Cajas de opciones, encabezados de tablas y líneas divisorias',
  },
  {
    key: 'color3',
    label: 'Botones y acentos',
    hint: 'Botones principales, opciones activas, brillos y selección del menú',
  },
  {
    key: 'textColor',
    label: 'Títulos y textos principales',
    hint: 'Encabezados, nombres de clientes, productos y textos destacados',
  },
  {
    key: 'mutedColor',
    label: 'Subtítulos y textos secundarios',
    hint: 'Descripciones, fechas, etiquetas e íconos inactivos',
  },
  {
    key: 'moneyColor',
    label: 'Valores de dinero y ganancias',
    hint: 'Montos en dinero, ganancias netas, ingresos y estados positivos',
  },
  {
    key: 'alertColor',
    label: 'Egresos, eliminar y alertas',
    hint: 'Salidas de dinero, botones de eliminar, stock bajo y advertencias',
  },
  {
    key: 'sidebarColor',
    label: 'Barra lateral (PC)',
    hint: 'Fondo del menú lateral izquierdo en computador',
  },
]

function ColorRow({ label, hint, hexValue, onChangeHex, onOpenPicker }) {
  const [rgbInput, setRgbInput] = useState(hexToRgbString(hexValue))
  const [hexInput, setHexInput] = useState(hexValue)
  const [copiedField, setCopiedField] = useState(null)

  useEffect(() => {
    setHexInput(hexValue)
    setRgbInput(hexToRgbString(hexValue))
  }, [hexValue])

  const handleCopy = async (field, text) => {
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
    setTimeout(() => setCopiedField(null), 1400)
  }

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
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
            <input
              className="input"
              style={{ marginTop: 0, flex: 1, minWidth: 0 }}
              value={hexInput}
              onChange={(e) => handleHexText(e.target.value)}
            />
            <button
              type="button"
              className="icon-pencil-btn"
              style={{ width: 34, height: 34, flexShrink: 0, color: copiedField === 'hex' ? 'var(--success-text)' : undefined }}
              title="Copiar HEX"
              aria-label="Copiar HEX"
              onClick={() => handleCopy('hex', String(hexInput || '').toUpperCase())}
            >
              {copiedField === 'hex' ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          </div>
        </div>
        <div>
          <label className="label" style={{ marginTop: 0 }}>RGB</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
            <input
              className="input"
              style={{ marginTop: 0, flex: 1, minWidth: 0 }}
              value={rgbInput}
              onChange={(e) => handleRgbText(e.target.value)}
            />
            <button
              type="button"
              className="icon-pencil-btn"
              style={{ width: 34, height: 34, flexShrink: 0, color: copiedField === 'rgb' ? 'var(--success-text)' : undefined }}
              title="Copiar RGB"
              aria-label="Copiar RGB"
              onClick={() => handleCopy('rgb', rgbInput)}
            >
              {copiedField === 'rgb' ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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

export default function SettingsView({
  user,
  appState,
  isPro = true,
  onRequirePro,
  businessMode = 'create',
  onChangeBusinessMode,
  onRestoreBackup,
  theme,
  onChangeTheme,
  addons,
  onChangeAddons,
  onSignOut,
  notify,
  onOpenPermissions,
  onResetAccount,
  onDeleteAccount,
}) {
  const cfg = { ...DEFAULT_THEME, ...(theme || {}) }
  const [activeColorKey, setActiveColorKey] = useState(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [currentPwd, setCurrentPwd] = useState('')
  const [verifyPinInput, setVerifyPinInput] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)
  const [lockCfg, setLockCfg] = useState(() => getAppLockConfig(user?.id))
  const [pinDraft, setPinDraft] = useState('')
  const [lockAuthPwd, setLockAuthPwd] = useState('')
  const [pendingLockAction, setPendingLockAction] = useState(null) // 'enable_pin' | 'disable_pin' | 'enable_bio' | 'disable_bio' | null
  const [verifyingLock, setVerifyingLock] = useState(false)
  const meta = user?.user_metadata || {}

  const updateLock = (patch) => {
    const next = { ...getAppLockConfig(user?.id), ...patch }
    setLockCfg(next)
    saveAppLockConfig(user?.id, next)
  }

  const verifyAccountPassword = async (pwd) => {
    if (!pwd) {
      notify('Ingresa tu contraseña actual para confirmar')
      return false
    }
    if (!user?.isOffline && navigator.onLine && user?.email) {
      const { error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: pwd,
      })
      if (error) {
        notify('Contraseña incorrecta')
        return false
      }
    }
    return true
  }

  const handleConfirmLockAction = async (e) => {
    e.preventDefault()
    if (!pendingLockAction) return
    setVerifyingLock(true)
    const ok = await verifyAccountPassword(lockAuthPwd)
    if (!ok) {
      setVerifyingLock(false)
      return
    }

    if (pendingLockAction === 'enable_pin') {
      if (pinDraft.length !== 4) {
        notify('La clave debe tener exactamente 4 dígitos')
        setVerifyingLock(false)
        return
      }
      updateLock({ ...lockCfg, pinEnabled: true, pin: pinDraft })
      notify('Clave de acceso activada')
    } else if (pendingLockAction === 'disable_pin') {
      updateLock({ ...lockCfg, pinEnabled: false, pin: '' })
      notify('Clave de acceso desactivada')
    } else if (pendingLockAction === 'enable_bio') {
      if (!isBiometricSupported()) {
        notify('Tu navegador o dispositivo no soporta huella táctil web')
        setVerifyingLock(false)
        return
      }
      try {
        const credId = await registerBiometricLock(user?.id, user?.email)
        updateLock({ ...lockCfg, biometricEnabled: true, credentialId: credId })
        notify('Huella táctil vinculada correctamente')
      } catch {
        notify('No se pudo vincular la huella en este dispositivo')
        setVerifyingLock(false)
        return
      }
    } else if (pendingLockAction === 'disable_bio') {
      updateLock({ ...lockCfg, biometricEnabled: false, credentialId: '' })
      notify('Huella táctil desvinculada')
    }

    setPendingLockAction(null)
    setLockAuthPwd('')
    setPinDraft('')
    setVerifyingLock(false)
  }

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

    // Jerarquía de verificación de identidad:
    // 1) Huella táctil -> 2) Clave de 4 dígitos -> 3) Contraseña actual
    if (lockCfg.biometricEnabled && lockCfg.credentialId) {
      try {
        const ok = await verifyBiometricLock(lockCfg.credentialId)
        if (!ok) {
          notify('Verificación con huella cancelada')
          setSavingPwd(false)
          return
        }
      } catch {
        notify('No se pudo verificar tu huella táctil')
        setSavingPwd(false)
        return
      }
    } else if (lockCfg.pinEnabled && (lockCfg.pinHash || lockCfg.pin)) {
      const pinOk = await verifyAppLockPin(user?.id, verifyPinInput.trim(), lockCfg)
      if (!pinOk) {
        notify('La clave de acceso de 4 dígitos es incorrecta')
        setSavingPwd(false)
        return
      }
    } else {
      if (!currentPwd) {
        notify('Ingresa tu contraseña actual para confirmar el cambio')
        setSavingPwd(false)
        return
      }
      if (!user?.isOffline && navigator.onLine && user?.email) {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPwd,
        })
        if (signInErr) {
          notify('La contraseña actual es incorrecta')
          setSavingPwd(false)
          return
        }
      }
    }

    if (user?.isOffline || !navigator.onLine) {
      saveOfflineAccount({
        id: user.id,
        email: user.email,
        password: newPwd,
        metadata: user.user_metadata,
      })
      notify('Contraseña actualizada en este dispositivo')
      setCurrentPwd('')
      setVerifyPinInput('')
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
      setCurrentPwd('')
      setVerifyPinInput('')
      setNewPwd('')
      setConfirmPwd('')
    }
    setSavingPwd(false)
  }

  return (
    <>
      <div className="settings-desktop-grid">
        <div className="settings-col">
      <div className="card" data-tour="config-temas">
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
              className={`btn ${!cfg.customEnabled && !cfg.basicEnabled && !cfg.premiumEnabled && !cfg.presetId && cfg.mode === m.id ? 'btn-primary' : 'btn-outline'}`}
              onClick={() =>
                updateTheme({
                  mode: m.id,
                  basicEnabled: false,
                  presetId: null,
                  premiumEnabled: false,
                  premiumId: null,
                  customEnabled: false,
                })
              }
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Temas básicos (activable para ahorrar espacio) */}
        <div className="row-between" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <div>
            <strong style={{ fontSize: 13 }}>Temas básicos</strong>
            <div className="muted" style={{ fontSize: 11 }}>13 paletas elegantes para la identidad de tu empresa</div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={Boolean(cfg.basicEnabled || (cfg.presetId && !cfg.premiumEnabled && !cfg.customEnabled))}
              onChange={(e) => {
                const on = e.target.checked
                updateTheme({
                  basicEnabled: on,
                  presetId: on ? cfg.presetId || PRESET_THEMES[0].id : null,
                  premiumEnabled: on ? false : cfg.premiumEnabled,
                  customEnabled: on ? false : cfg.customEnabled,
                })
              }}
            />
            <span className="switch-slider" />
          </label>
        </div>

        {(cfg.basicEnabled || (cfg.presetId && !cfg.premiumEnabled && !cfg.customEnabled)) && (
          <div className="preset-theme-grid" style={{ marginTop: 12 }}>
            {PRESET_THEMES.map((preset) => {
              const isSelected = !cfg.customEnabled && !cfg.premiumEnabled && cfg.presetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-theme-card ${isSelected ? 'active' : ''}`}
                  style={{
                    borderColor: isSelected ? preset.primary : 'transparent',
                  }}
                  onClick={() =>
                    updateTheme({
                      basicEnabled: true,
                      presetId: preset.id,
                      premiumEnabled: false,
                      customEnabled: false,
                    })
                  }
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
        )}

        {/* Temas Premium con degradado (activable, versión Clara y Oscura) */}
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <ProLockedWrap
            locked={!isPro}
            onLockedClick={() => onRequirePro?.('Los Temas Premium')}
            style={{ borderRadius: 14 }}
          >
            <div
              className="row-between"
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--surface-sub)',
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ fontSize: 13 }}>Temas Premium</strong>
                <div className="muted" style={{ fontSize: 11 }}>Degradados exclusivos en versión clara y oscura</div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.premiumEnabled)}
                  onChange={(e) => {
                    const on = e.target.checked
                    if (on && !isPro) {
                      onRequirePro?.('Los Temas Premium')
                      return
                    }
                    updateTheme({
                      premiumEnabled: on,
                      premiumId: on ? cfg.premiumId || PREMIUM_THEMES[0].id : null,
                      basicEnabled: on ? false : cfg.basicEnabled,
                      presetId: on ? null : cfg.presetId,
                      customEnabled: on ? false : cfg.customEnabled,
                    })
                  }}
                />
                <span className="switch-slider" />
              </label>
            </div>
          </ProLockedWrap>
        </div>

        {cfg.premiumEnabled && (
          <div style={{ marginTop: 12 }}>
            <div className="chip-box" style={{ marginTop: 0, marginBottom: 10 }}>
              <button
                type="button"
                className={`chip-option ${(cfg.premiumBase || 'light') === 'light' ? 'active' : ''}`}
                onClick={() => updateTheme({ premiumBase: 'light' })}
              >
                Base Clara
              </button>
              <button
                type="button"
                className={`chip-option ${cfg.premiumBase === 'dark' ? 'active' : ''}`}
                onClick={() => updateTheme({ premiumBase: 'dark' })}
              >
                Base Oscura
              </button>
            </div>

            <div className="preset-theme-grid">
              {PREMIUM_THEMES.map((prem) => {
                const isSelected = cfg.premiumEnabled && cfg.premiumId === prem.id
                const grad = `linear-gradient(135deg, ${prem.stops[0]} 0%, ${prem.stops[1]} 52%, ${prem.stops[2]} 100%)`
                return (
                  <ProLockedWrap
                    key={prem.id}
                    locked={!isPro}
                    reflectiveWhenUnlocked
                    onLockedClick={() => onRequirePro?.('Los Temas Premium')}
                    style={{ borderRadius: 14 }}
                  >
                    <button
                      type="button"
                      className={`preset-theme-card ${isSelected ? 'active' : ''}`}
                      style={{
                        width: '100%',
                        borderColor: isSelected ? prem.primary : 'transparent',
                      }}
                      onClick={() =>
                        updateTheme({
                          premiumEnabled: true,
                          premiumId: prem.id,
                          basicEnabled: false,
                          presetId: null,
                          customEnabled: false,
                        })
                      }
                    >
                      <div
                        className="premium-gradient-box"
                        style={{ background: grad }}
                        aria-hidden="true"
                      />
                      <span className="preset-theme-name">{prem.name}</span>
                    </button>
                  </ProLockedWrap>
                )
              })}
            </div>
          </div>
        )}

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <ProLockedWrap
            locked={!isPro}
            onLockedClick={() => onRequirePro?.('Los colores personalizados')}
            style={{ borderRadius: 14 }}
          >
            <div
              className="row-between"
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--surface-sub)',
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ fontSize: 13 }}>Colores personalizados (Custom)</strong>
                <div className="muted" style={{ fontSize: 11 }}>Activa para editar cada grupo de colores a tu gusto</div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.customEnabled)}
                  onChange={(e) => {
                    const on = e.target.checked
                    if (on && !isPro) {
                      onRequirePro?.('Los colores personalizados')
                      return
                    }
                    updateTheme({
                      customEnabled: on,
                      basicEnabled: on ? false : cfg.basicEnabled,
                      presetId: on ? null : cfg.presetId,
                      premiumEnabled: on ? false : cfg.premiumEnabled,
                    })
                  }}
                />
                <span className="switch-slider" />
              </label>
            </div>
          </ProLockedWrap>
        </div>

        {cfg.customEnabled && (
          <div style={{ marginTop: 12 }}>
            {CUSTOM_COLOR_GROUPS.map((group) => (
              <ColorRow
                key={group.key}
                label={group.label}
                hint={group.hint}
                hexValue={cfg[group.key] || DEFAULT_THEME[group.key]}
                onChangeHex={(v) => updateTheme({ [group.key]: v })}
                onOpenPicker={() => setActiveColorKey(group.key)}
              />
            ))}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: 6 }}
              onClick={() => updateTheme({ ...DEFAULT_THEME, customEnabled: true })}
            >
              Restaurar colores por defecto
            </button>
          </div>
        )}

        {activeColorKey && (
          <Suspense fallback={null}>
            <ColorPickerModal
              title={CUSTOM_COLOR_GROUPS.find((g) => g.key === activeColorKey)?.label || 'Elegir color'}
              hexValue={cfg[activeColorKey] || DEFAULT_THEME[activeColorKey]}
              onChangeHex={(v) => updateTheme({ [activeColorKey]: v })}
              onClose={() => setActiveColorKey(null)}
            />
          </Suspense>
        )}
      </div>

      {onChangeBusinessMode && (
        <div className="card">
          <h3 className="card-title">Tipo de emprendimiento</h3>
          <div className="card-sub">
            Cambia entre fabricación con insumos o reventa directa de productos
          </div>
          <div className="chip-box" style={{ marginTop: 12 }}>
            <button
              type="button"
              className={`chip-option ${businessMode === 'create' ? 'active' : ''}`}
              onClick={() => onChangeBusinessMode('create')}
            >
              Creo desde 0
            </button>
            <button
              type="button"
              className={`chip-option ${businessMode === 'resell' ? 'active' : ''}`}
              onClick={() => onChangeBusinessMode('resell')}
            >
              Compro y vendo
            </button>
          </div>
        </div>
      )}

      <div className="card" data-tour="config-complementos">
        <h3 className="card-title">Complementos</h3>
        <div className="card-sub">Activa funciones avanzadas solo cuando tu negocio las necesite</div>

        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
          <ProLockedWrap
            locked={!isPro}
            onLockedClick={() => onRequirePro?.('El complemento Al por mayor')}
            style={{ borderRadius: 14 }}
          >
            <div
              className="row-between"
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--surface-sub)',
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ fontSize: 13 }}>Al por mayor</strong>
                <div className="muted" style={{ fontSize: 11 }}>
                  Precio automático al por mayor según la cantidad mínima configurada
                </div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={Boolean(addons?.wholesale)}
                  onChange={(e) => {
                    if (e.target.checked && !isPro) {
                      onRequirePro?.('El complemento Al por mayor')
                      return
                    }
                    onChangeAddons?.({ ...(addons || {}), wholesale: e.target.checked })
                    notify(e.target.checked ? 'Complemento Al por mayor activado' : 'Complemento Al por mayor desactivado')
                  }}
                />
                <span className="switch-slider" />
              </label>
            </div>
          </ProLockedWrap>
        </div>
      </div>

      <StorageDataSection
        appState={appState}
        onRestoreBackup={onRestoreBackup}
        notify={notify}
      />
        </div>

        <div className="settings-col">
      <div className="card">
        <h3 className="card-title">Información personal</h3>
        <div className="card-sub">Datos vinculados a tu cuenta</div>

        <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.7 }} className="muted">
          <div><strong>Usuario:</strong> {meta.username ? `@${meta.username}` : '-'}</div>
          <div><strong>Correo:</strong> {user?.email || '-'}</div>
          <div><strong>Teléfono:</strong> {meta.phone_number || user?.phone || '-'}</div>
          {meta.company_name && <div><strong>Empresa:</strong> {meta.company_name}</div>}
        </div>
      </div>

      <div className="card" data-tour="config-seguridad">
        <h3 className="card-title">Seguridad</h3>
        <div className="card-sub">Protección de acceso y cambio de contraseña</div>

        {/* Bloqueo con Clave de 4 dígitos y Huella táctil */}
        <div style={{ marginTop: 12 }}>
          <div className="row-between">
            <div>
              <strong style={{ fontSize: 13 }}>Clave de acceso (4 dígitos)</strong>
              <div className="muted" style={{ fontSize: 11 }}>
                Pide una clave de 4 dígitos cada vez que entres a tu cuenta
              </div>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={Boolean(lockCfg.pinEnabled)}
                onChange={(e) => {
                  setLockAuthPwd('')
                  setPinDraft('')
                  setPendingLockAction(e.target.checked ? 'enable_pin' : 'disable_pin')
                }}
              />
              <span className="switch-slider" />
            </label>
          </div>

          <div className="row-between" style={{ marginTop: 12 }}>
            <div>
              <strong style={{ fontSize: 13 }}>Huella táctil / Biométrico</strong>
              <div className="muted" style={{ fontSize: 11 }}>
                Vincula la huella de tu celular para desbloquear My Balance
              </div>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={Boolean(lockCfg.biometricEnabled)}
                onChange={(e) => {
                  setLockAuthPwd('')
                  setPendingLockAction(e.target.checked ? 'enable_bio' : 'disable_bio')
                }}
              />
              <span className="switch-slider" />
            </label>
          </div>

          {pendingLockAction && (
            <form
              onSubmit={handleConfirmLockAction}
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 12,
                background: 'var(--surface-sub)',
                border: '1px solid var(--border)',
              }}
            >
              <strong style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
                {pendingLockAction === 'enable_pin'
                  ? 'Activar clave de 4 dígitos'
                  : pendingLockAction === 'disable_pin'
                  ? 'Desactivar clave de 4 dígitos'
                  : pendingLockAction === 'enable_bio'
                  ? 'Vincular huella táctil'
                  : 'Desvincular huella táctil'}
              </strong>

              <label className="label" style={{ marginTop: 0 }}>Confirma tu contraseña actual</label>
              <div className="pwd-wrap">
                <input
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  value={lockAuthPwd}
                  onChange={(e) => setLockAuthPwd(e.target.value)}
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

              {pendingLockAction === 'enable_pin' && (
                <>
                  <label className="label">Nueva clave de 4 dígitos</label>
                  <input
                    className="input"
                    style={{ letterSpacing: 6, textAlign: 'center', fontWeight: 800 }}
                    type="tel"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    required
                  />
                </>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setPendingLockAction(null)
                    setLockAuthPwd('')
                    setPinDraft('')
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={verifyingLock}
                >
                  {verifyingLock ? 'Verificando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          )}
        </div>

        <form onSubmit={handleChangePassword} style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          {lockCfg.biometricEnabled && lockCfg.credentialId ? (
            <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
              Al guardar se te pedirá confirmar con tu <strong>huella táctil</strong>.
            </div>
          ) : lockCfg.pinEnabled && lockCfg.pin ? (
            <>
              <label className="label" style={{ marginTop: 0 }}>Clave de acceso actual (4 dígitos)</label>
              <input
                className="input"
                type="tel"
                inputMode="numeric"
                maxLength={4}
                style={{ letterSpacing: 6, textAlign: 'center', fontWeight: 700 }}
                value={verifyPinInput}
                onChange={(e) => setVerifyPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                required
              />
            </>
          ) : (
            <>
              <label className="label" style={{ marginTop: 0 }}>Contraseña actual</label>
              <div className="pwd-wrap">
                <input
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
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
            </>
          )}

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
        <h3 className="card-title">Permisos y Sesión</h3>
        <div className="card-sub">Notificaciones, almacenamiento offline y cierre de sesión</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <button type="button" className="btn btn-outline" onClick={onOpenPermissions}>
            Revisar permisos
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

      <div className="card">
        <h3 className="card-title" style={{ color: 'var(--danger-text)' }}>Gestión de Cuenta</h3>
        <div className="card-sub">Restablecer todos los datos en 0 o eliminar tu cuenta permanentemente</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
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
            style={{ color: 'var(--danger-text)', borderColor: 'rgba(239, 68, 68, 0.45)' }}
            onClick={() => setShowDeleteConfirm(true)}
          >
            Eliminar cuenta
          </button>
        </div>
      </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setShowDeleteConfirm(false))}>
          <div className="receipt-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ color: 'var(--danger-text)' }}>
              ¿Eliminar tu cuenta permanentemente?
            </h3>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
              Esta acción borrará de forma definitiva tu perfil, todos tus pedidos, finanzas, inventario y productos de este dispositivo y de la nube. <strong>No se puede deshacer.</strong>
            </p>
            <div className="row-between" style={{ marginTop: 16, gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                disabled={deletingAccount}
                onClick={(e) => suctionClose(e, () => setShowDeleteConfirm(false))}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, background: 'var(--danger)' }}
                disabled={deletingAccount}
                onClick={async () => {
                  setDeletingAccount(true)
                  try {
                    await onDeleteAccount?.()
                  } finally {
                    setDeletingAccount(false)
                    setShowDeleteConfirm(false)
                  }
                }}
              >
                {deletingAccount ? 'Eliminando...' : 'Sí, eliminar cuenta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResetConfirm && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setShowResetConfirm(false))}>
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
                onClick={(e) => suctionClose(e, () => setShowResetConfirm(false))}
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
