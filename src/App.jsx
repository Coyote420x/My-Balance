import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import defaultAvatarImg from './assets/avatars/1.jpg'
import AnimatedCounter from './components/AnimatedCounter'
import AnimatedList from './components/AnimatedList'
import AppIntroSplash from './components/AppIntroSplash'
import AppLoadingOverlay from './components/AppLoadingOverlay'
import DurationPicker, { formatDurationHours } from './components/DurationPicker'
import MobileFloatingNav from './components/MobileFloatingNav'
import NumericInput from './components/NumericInput'
import PhoneInput, { validatePhone } from './components/PhoneInput'
import ProLockedWrap from './components/ProLockedWrap'
import ScreenEdgeFlash from './components/ScreenEdgeFlash'
import StepperInput from './components/StepperInput'
import { getAppLockConfig } from './lib/appLock'
import { isProAvatarSrc } from './lib/avatars'
import { syncPublicCatalog } from './lib/catalog'
import { DEFAULT_WORK_SCHEDULE, INITIAL_STATE, UNIT_OPTIONS } from './lib/defaults'
import { generateCustomReference, vibrateSoft } from './lib/haptics'
import { suctionClose } from './lib/modalSuction'
import { checkTodayDeliveryAlerts, sendSystemNotification } from './lib/notifications'
import { getOfflineSession, setOfflineSession, syncPendingOfflineAccounts } from './lib/offlineAuth'
import { generateReceiptBlob } from './lib/receiptImage'
import { formatDateTime, formatHourLabel, recalculateQueue } from './lib/scheduler'
import {
  fetchCloudState,
  formatCOP,
  loadLocalState,
  saveLocalState,
  syncStateToCloud,
} from './lib/storage'
import { supabase } from './lib/supabase'
import { applyThemeToDocument, DEFAULT_THEME } from './lib/theme'
import { checkCredentialsAvailability, logUserRegistration, normalizeUsername } from './lib/userLog'

const AppFarewellSplash = lazy(() => import('./components/AppFarewellSplash'))
const AppLockScreen = lazy(() => import('./components/AppLockScreen'))
const AuthScreen = lazy(() => import('./components/AuthScreen'))
const BalanceExportModal = lazy(() => import('./components/BalanceExportModal'))
const BusinessModeModal = lazy(() => import('./components/BusinessModeModal'))
const CalendarNotes = lazy(() => import('./components/CalendarNotes'))
const ExecutiveAnalytics = lazy(() => import('./components/ExecutiveAnalytics'))
const HelpGuideModal = lazy(() => import('./components/HelpGuideModal'))
const PermissionsModal = lazy(() => import('./components/PermissionsModal'))
const PlansModal = lazy(() => import('./components/PlansModal'))
const ProfileView = lazy(() => import('./components/ProfileView'))
const QuoteModal = lazy(() => import('./components/QuoteModal'))
const CatalogModal = lazy(() => import('./components/CatalogModal'))
const SettingsView = lazy(() => import('./components/SettingsView'))
const SpotlightTutorial = lazy(() => import('./components/SpotlightTutorial'))
const WebLandingPage = lazy(() => import('./components/WebLandingPage'))

gsap.registerPlugin(useGSAP)

function getLaunchMode() {
  if (typeof window === 'undefined') {
    return { webRequested: false, appRequested: false }
  }

  const params = new URLSearchParams(window.location.search)
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'

  return {
    // ?web=1 is an explicit escape hatch when a phone has an installed PWA
    // that intercepts the same domain.
    webRequested: params.get('web') === '1' || params.get('vista') === 'web' || pathname === '/web',
    appRequested: params.get('app') === '1' || pathname === '/app',
  }
}

function Icon({ name, size = 18 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }
  if (name === 'panel') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    )
  }
  if (name === 'prod') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 15" />
      </svg>
    )
  }
  if (name === 'fin') {
    return (
      <svg {...props}>
        <line x1="12" y1="2" x2="12" y2="22" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    )
  }
  if (name === 'inv') {
    return (
      <svg {...props}>
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    )
  }
  if (name === 'perfil') {
    return (
      <svg {...props}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
    )
  }
  if (name === 'config') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    )
  }
  return (
    <svg {...props}>
      <path d="M12 3l1.9 3.9L18 8.8l-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.1-1.9z" />
    </svg>
  )
}

export default function App() {
  const launchMode = getLaunchMode()
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [appUnlocked, setAppUnlocked] = useState(false)
  const [introDone, setIntroDone] = useState(() => {
    if (typeof window === 'undefined') return false
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true
    return !standalone
  })
  const [webAuthMode, setWebAuthMode] = useState(null) // null = landing web | 'login' | 'register'
  const isStandaloneDisplay =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true)
  const isStandaloneApp = launchMode.appRequested || (isStandaloneDisplay && !launchMode.webRequested)
  const [farewellName, setFarewellName] = useState(null)
  const [mustResetPwd, setMustResetPwd] = useState(() => {
    try {
      return localStorage.getItem('mybalance_must_reset_pwd') === '1'
    } catch {
      return false
    }
  })

  // Mantener el tema corporativo original en la pantalla de inicio de sesión (sin temas de usuario)
  useEffect(() => {
    if (!session?.user) {
      applyThemeToDocument(DEFAULT_THEME)
    } else {
      try {
        setMustResetPwd(localStorage.getItem('mybalance_must_reset_pwd') === '1')
      } catch {}
    }
  }, [session?.user])

  useEffect(() => {
    const checkAuth = async () => {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData.session) {
        const offlineUser = getOfflineSession()
        setSession(offlineUser ? { user: offlineUser } : null)
        setAuthLoading(false)
        return
      }
      if (navigator.onLine) {
        try {
          const { data: userData, error: userErr } = await supabase.auth.getUser()
          const isDeletedOrInvalid =
            userErr &&
            (userErr.status === 401 ||
              userErr.status === 403 ||
              userErr.message?.toLowerCase().includes('does not exist'))
          if (isDeletedOrInvalid) {
            setOfflineSession(null)
            await supabase.auth.signOut().catch(() => {})
            setSession(null)
            setAuthLoading(false)
            return
          }
          if (userData?.user) {
            logUserRegistration(userData.user)
          }
        } catch {
          // Mantener sesión local si no hay red
        }
      } else if (sessionData.session?.user) {
        logUserRegistration(sessionData.session.user)
      }
      setSession(sessionData.session)
      setAuthLoading(false)
    }

    checkAuth()
    syncPendingOfflineAccounts()
    const onNetOnline = () => syncPendingOfflineAccounts()
    window.addEventListener('online', onNetOnline)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession) {
        setSession(nextSession)
        if (nextSession.user) logUserRegistration(nextSession.user)
      } else {
        const offlineUser = getOfflineSession()
        setSession(offlineUser ? { user: offlineUser } : null)
      }
      setAuthLoading(false)
    })
    return () => {
      window.removeEventListener('online', onNetOnline)
      sub.subscription.unsubscribe()
    }
  }, [])

  // Auto-bloqueo tras 5 minutos de inactividad cuando el usuario tiene PIN o Huella activo
  useEffect(() => {
    if (!session?.user?.id || !appUnlocked) return
    const cfg = getAppLockConfig(session.user.id)
    if (!cfg.pinEnabled && !cfg.biometricEnabled) return

    const IDLE_MS = 5 * 60 * 1000
    let idleTimer = setTimeout(() => setAppUnlocked(false), IDLE_MS)
    const resetIdle = () => {
      clearTimeout(idleTimer)
      idleTimer = setTimeout(() => setAppUnlocked(false), IDLE_MS)
    }
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll']
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }))
    return () => {
      clearTimeout(idleTimer)
      events.forEach((ev) => window.removeEventListener(ev, resetIdle))
    }
  }, [session?.user?.id, appUnlocked])

  const performSignOut = async () => {
    setOfflineSession(null)
    setSession(null)
    setAppUnlocked(false)
    try {
      await supabase.auth.signOut()
    } catch {
      // ignore
    }
  }

  const handleSignOut = (withFarewell = false) => {
    vibrateSoft(10)
    if (withFarewell && session?.user) {
      const m = session.user.user_metadata || {}
      const name = m.first_name || m.full_name || m.name || m.username || ''
      setFarewellName(name || 'usuario')
      return
    }
    performSignOut()
  }

  if (farewellName !== null) {
    return (
      <Suspense fallback={null}>
        <AppFarewellSplash
          displayName={farewellName === 'usuario' ? '' : farewellName}
          onComplete={() => {
            setFarewellName(null)
            performSignOut()
          }}
        />
      </Suspense>
    )
  }

  if (!introDone && (isStandaloneApp || webAuthMode || session?.user)) {
    return <AppIntroSplash onComplete={() => setIntroDone(true)} />
  }

  if (authLoading && (isStandaloneApp || webAuthMode)) {
    return <AppLoadingOverlay visible={true} message="Iniciando My Balance..." />
  }

  if (!session?.user) {
    if (!isStandaloneApp && !webAuthMode) {
      return (
        <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#ffffff' }} />}>
          <WebLandingPage
            onOpenLogin={() => setWebAuthMode('login')}
            onOpenRegister={() => setWebAuthMode('register')}
          />
        </Suspense>
      )
    }
    return (
      <Suspense fallback={<AppLoadingOverlay visible={true} message="Cargando acceso..." />}>
        <AuthScreen
          initialMode={webAuthMode || 'login'}
          onBackToLanding={!isStandaloneApp ? () => setWebAuthMode(null) : undefined}
          onOfflineAuth={(u) => setSession({ user: u })}
        />
      </Suspense>
    )
  }

  if (mustResetPwd) {
    return (
      <ForceResetPasswordStep
        user={session.user}
        onDone={() => {
          try {
            localStorage.removeItem('mybalance_must_reset_pwd')
          } catch {}
          setMustResetPwd(false)
        }}
        onCancel={() => {
          try {
            localStorage.removeItem('mybalance_must_reset_pwd')
          } catch {}
          setMustResetPwd(false)
          handleSignOut()
        }}
      />
    )
  }

  if (!session.user.user_metadata?.phone_number && !session.user.phone) {
    return (
      <CompleteProfileStep
        user={session.user}
        onSaved={(u) => setSession({ ...session, user: u })}
        onCancel={handleSignOut}
      />
    )
  }

  const lockCfg = getAppLockConfig(session.user.id)
  if (!appUnlocked && (lockCfg.pinEnabled || lockCfg.biometricEnabled)) {
    return (
      <Suspense fallback={null}>
        <AppLockScreen
          userId={session.user.id}
          config={lockCfg}
          onUnlock={() => setAppUnlocked(true)}
          onSignOut={() => {
            setAppUnlocked(false)
            handleSignOut()
          }}
        />
      </Suspense>
    )
  }

  return (
    <Suspense fallback={null}>
      <Dashboard user={session.user} onSignOut={() => handleSignOut(true)} />
    </Suspense>
  )
}

function ForceResetPasswordStep({ user, onDone, onCancel }) {
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (newPwd.length < 8) {
      setErr('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (newPwd !== confirmPwd) {
      setErr('Las contraseñas no coinciden.')
      return
    }
    setSaving(true)
    setErr('')
    const { error } = await supabase.auth.updateUser({ password: newPwd })
    if (error) {
      setErr(error.message)
      setSaving(false)
      return
    }
    setSaving(false)
    onDone()
  }

  return (
    <div className="auth-wrap">
      <AppLoadingOverlay visible={saving} message="Actualizando tu contraseña..." />
      <div className="auth-card">
        <div className="auth-header">
          <img src="/logo.png" alt="My Balance" className="auth-logo" />
          <h1 className="auth-title">Nueva contraseña</h1>
          <div className="muted" style={{ fontSize: 13 }}>
            Código verificado para {user.email}. Crea tu nueva contraseña para continuar.
          </div>
        </div>
        {err && (
          <div className="badge badge-danger" style={{ width: '100%', padding: '8px 12px', marginBottom: 10, whiteSpace: 'normal' }}>
            {err}
          </div>
        )}
        <form onSubmit={handleSubmit}>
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
          <label className="label">Confirmar nueva contraseña</label>
          <input
            className="input"
            type={showPwd ? 'text' : 'password'}
            minLength={6}
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            required
          />
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={saving} type="submit">
            {saving ? 'Guardando...' : 'Guardar nueva contraseña'}
          </button>
          <button
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 8 }}
            disabled={saving}
            type="button"
            onClick={onCancel}
          >
            Cancelar
          </button>
        </form>
      </div>
    </div>
  )
}

function CompleteProfileStep({ user, onSaved, onCancel }) {
  const [username, setUsername] = useState(user.user_metadata?.username || '')
  const [countryCode, setCountryCode] = useState('+57')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const handleSave = async (e) => {
    e.preventDefault()
    const cleanUser = normalizeUsername(username)
    if (cleanUser.length < 3) {
      setErr('El nombre de usuario debe tener al menos 3 caracteres.')
      return
    }
    const phoneCheck = validatePhone(countryCode, phoneDigits)
    if (!phoneCheck.valid) {
      setErr(phoneCheck.error)
      return
    }

    setSaving(true)
    setErr('')
    const conflictError = await checkCredentialsAvailability({
      phone: phoneCheck.fullPhone,
      username: cleanUser,
    })
    if (conflictError) {
      setErr(conflictError)
      setSaving(false)
      return
    }

    const { data, error } = await supabase.auth.updateUser({
      data: { username: cleanUser, phone_number: phoneCheck.fullPhone },
    })
    if (error) {
      setErr(error.message)
      setSaving(false)
      return
    }
    if (data?.user) {
      await logUserRegistration(data.user)
      onSaved(data.user)
    }
    setSaving(false)
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-header">
          <img src="/logo.png" alt="My Balance" className="auth-logo" />
          <h1 className="auth-title">Completa tu registro</h1>
          <div className="muted" style={{ fontSize: 13 }}>
            Elige tu nombre de usuario único y tu teléfono para continuar
          </div>
        </div>
        {err && <div className="badge badge-danger" style={{ width: '100%', padding: '8px 12px', marginBottom: 10, whiteSpace: 'normal' }}>{err}</div>}
        <form onSubmit={handleSave}>
          <label className="label">Nombre de usuario (único)</label>
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
            required
          />
          <label className="label">Número de teléfono</label>
          <PhoneInput
            countryCode={countryCode}
            onCountryChange={setCountryCode}
            digits={phoneDigits}
            onDigitsChange={setPhoneDigits}
          />
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={saving} type="submit">
            {saving ? 'Guardando...' : 'Guardar y entrar'}
          </button>
          <button
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 8 }}
            disabled={saving}
            type="button"
            onClick={onCancel}
          >
            Cancelar
          </button>
        </form>
      </div>
    </div>
  )
}

function getStockBarColors(pct) {
  // Porcentaje bajo: rojo claro/intenso; medio: ámbar; alto: verde de claro a más oscuro según más cantidad
  if (pct <= 30) return { bar: '#ef4444', badge: 'badge-danger', label: 'Stock bajo' }
  if (pct <= 65) return { bar: '#f59e0b', badge: 'badge-warning', label: 'Nivel medio' }
  if (pct <= 90) return { bar: '#10b981', badge: 'badge-success', label: 'Cantidad suficiente' }
  return { bar: '#047857', badge: 'badge-success', label: 'Stock óptimo' }
}

function Dashboard({ user, onSignOut }) {
  const [state, setState] = useState(() => loadLocalState(user.id))
  const [tab, setTab] = useState('panel')
  const [showPerms, setShowPerms] = useState(() => {
    try {
      return !localStorage.getItem(`my_balance_perms_asked_${user.id}`)
    } catch {
      return false
    }
  })
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [rescheduleId, setRescheduleId] = useState(null)
  const [rescheduleValue, setRescheduleValue] = useState('')
  const [selectedTx, setSelectedTx] = useState(null)
  const [toast, setToast] = useState('')
  const [stockAlertBanner, setStockAlertBanner] = useState('')
  const [flashEvent, setFlashEvent] = useState(null)
  const stockAlertTimerRef = useRef(null)
  const toastTimerRef = useRef(null)
  const stockBannerElRef = useRef(null)
  const toastBannerElRef = useRef(null)
  const newOrderFormRef = useRef(null)
  const flashSeqRef = useRef(0)

  const triggerEdgeFlash = (color) => {
    flashSeqRef.current += 1
    setFlashEvent({ id: flashSeqRef.current, color })
  }

  const notify = (msg) => {
    setToast(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      if (toastBannerElRef.current) {
        gsap.to(toastBannerElRef.current, {
          y: -34,
          opacity: 0,
          scale: 0.96,
          duration: 0.28,
          ease: 'power2.in',
          onComplete: () => setToast(''),
        })
      } else {
        setToast('')
      }
    }, 3720)
  }

  const triggerStockBanner = (text) => {
    setStockAlertBanner(text)
    triggerEdgeFlash('red')
    if (stockAlertTimerRef.current) clearTimeout(stockAlertTimerRef.current)
    stockAlertTimerRef.current = setTimeout(() => {
      if (stockBannerElRef.current) {
        gsap.to(stockBannerElRef.current, {
          y: -38,
          opacity: 0,
          scale: 0.96,
          duration: 0.3,
          ease: 'power2.in',
          onComplete: () => setStockAlertBanner(''),
        })
      } else {
        setStockAlertBanner('')
      }
    }, 3700)
  }

  // Modal de Caja (Inversión Disponible / Ganancias Netas) en Panel
  const [activeBoxModal, setActiveBoxModal] = useState(null) // 'inversion' | 'ganancia' | null
  const [boxPctInput, setBoxPctInput] = useState('40')

  // Modal Crear / Editar Insumo (Inventario)
  const [materialModal, setMaterialModal] = useState(null) // null | { id, name, unit, desc, stock, sufficientAmount, restockAmount }
  // Modal Reponer espontáneo (+)
  const [customRestockMat, setCustomRestockMat] = useState(null) // null | material
  const [customRestockQty, setCustomRestockQty] = useState('')

  // Modal Crear / Editar Producto
  const [productModal, setProductModal] = useState(null) // null | { id, name, price, investmentCost, durationHours, recipe: {} }
  const [scheduleModal, setScheduleModal] = useState(null) // null | schedule config
  const [holidayDateInput, setHolidayDateInput] = useState('')
  const [scheduleViewMode, setScheduleViewMode] = useState('lista') // 'lista' | 'gantt'
  const [showBalanceModal, setShowBalanceModal] = useState(false)
  const [orderToDelete, setOrderToDelete] = useState(null)
  const [itemToDelete, setItemToDelete] = useState(null) // { type: 'material' | 'product', item }
  const [deliverWarnOrder, setDeliverWarnOrder] = useState(null)
  const [priorityToastId, setPriorityToastId] = useState(null)
  const [priorityModalOrder, setPriorityModalOrder] = useState(null)
  const [priorityModalDate, setPriorityModalDate] = useState('')
  const [showTutorial, setShowTutorial] = useState(false)
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [forceCloseNavSignal, setForceCloseNavSignal] = useState(0)
  const [forceOpenNavSignal, setForceOpenNavSignal] = useState(0)
  const [cloudChecked, setCloudChecked] = useState(() => !navigator.onLine || Boolean(user.isOffline))

  const tabHistoryRef = useRef([])
  const lastBackPressRef = useRef(0)
  const mainRef = useRef(null)

  const navigateTo = (nextTab) => {
    vibrateSoft(8)
    if (nextTab === tab) return
    tabHistoryRef.current.push(tab)
    window.history.pushState({ myBalanceTab: nextTab }, '')
    setTab(nextTab)
  }

  useEffect(() => {
    window.history.replaceState({ myBalanceTab: 'panel' }, '')
    window.history.pushState({ myBalanceGuard: true }, '')

    const onPopState = () => {
      if (showTutorial) {
        try {
          localStorage.setItem(`my_balance_tour_done_${user.id}`, '1')
        } catch {
          // ignore
        }
        setShowTutorial(false)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (selectedTx) {
        setSelectedTx(null)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (activeBoxModal) {
        setActiveBoxModal(null)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (materialModal) {
        setMaterialModal(null)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (customRestockMat) {
        setCustomRestockMat(null)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (productModal) {
        setProductModal(null)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (showNewOrder) {
        setShowNewOrder(false)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (tabHistoryRef.current.length > 0) {
        const prevTab = tabHistoryRef.current.pop()
        setTab(prevTab)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (tab !== 'panel') {
        setTab('panel')
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }

      const now = Date.now()
      if (now - lastBackPressRef.current < 2200) {
        return
      }
      lastBackPressRef.current = now
      notify('Desliza o presiona atrás otra vez para salir')
      window.history.pushState({ myBalanceGuard: true }, '')
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [tab, selectedTx, activeBoxModal, materialModal, customRestockMat, productModal, showNewOrder, showTutorial, user.id])

  // En PC: tecla Escape cierra la ventana emergente, vista ampliada o tutorial activo con su animación
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return
      const tourSkip = document.querySelector('.tour-skip-btn')
      if (tourSkip) {
        e.preventDefault()
        tourSkip.click()
        return
      }
      const fsOverlays = document.querySelectorAll('.exec-fs-overlay')
      if (fsOverlays.length > 0) {
        e.preventDefault()
        fsOverlays[fsOverlays.length - 1].click()
        return
      }
      const backdrops = document.querySelectorAll('.modal-backdrop')
      if (backdrops.length > 0) {
        e.preventDefault()
        backdrops[backdrops.length - 1].click()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // En PC únicamente (mouse): animación GSAP táctil de botón presionado y rebote al hacer clic
  useEffect(() => {
    const mq = window.matchMedia?.('(hover: hover) and (pointer: fine)')
    if (!mq?.matches) return

    const onPointerDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      const btn = e.target?.closest?.(
        'button:not(:disabled), .btn:not(:disabled), .chip-option, .side-btn, .cal-day, .help-icon-btn, .icon-pencil-btn, .btn-minus, .help-tab, .tour-btn-pri, .tour-btn-sec'
      )
      if (!btn || btn.classList.contains('exec-chart-btn')) return
      gsap.killTweensOf(btn, 'scale')
      gsap
        .timeline()
        .to(btn, { scale: 0.93, duration: 0.075, ease: 'power2.out', force3D: true })
        .to(btn, { scale: 1, duration: 0.22, ease: 'back.out(2.2)', clearProps: 'transform' })
    }

    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [])

  useEffect(() => {
    applyThemeToDocument(state.theme)
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const handler = () => applyThemeToDocument(state.theme)
    mq.addEventListener?.('change', handler)
    return () => mq.removeEventListener?.('change', handler)
  }, [state.theme])

  // Form nuevo pedido
  const [clientName, setClientName] = useState('')
  const [clientCountryCode, setClientCountryCode] = useState('+57')
  const [clientPhone, setClientPhone] = useState('')
  const [showHelpModal, setShowHelpModal] = useState(false)
  const [showQuoteModal, setShowQuoteModal] = useState(false)
  const [showCatalogModal, setShowCatalogModal] = useState(false)
  const [showPlansModal, setShowPlansModal] = useState(false)
  const [showSyncDoneIcon, setShowSyncDoneIcon] = useState(false)
  const prevPendingSyncRef = useRef(state.pendingSync)
  const sideNavRef = useRef(null)
  const sidePillRef = useRef(null)
  const [productId, setProductId] = useState('')
  const [orderCart, setOrderCart] = useState([]) // [{ productId, quantity }]
  const [deposit, setDeposit] = useState('')
  const [depositMode, setDepositMode] = useState('inversion') // 'inversion' | 'otro'
  const [orderQty, setOrderQty] = useState('1')
  const [useCustomStartDate, setUseCustomStartDate] = useState(false)
  const [customStartAt, setCustomStartAt] = useState('')
  const [orderPriority, setOrderPriority] = useState(false)
  const [orderMaxDate, setOrderMaxDate] = useState('')
  const [showNewPriorityAnim, setShowNewPriorityAnim] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('transferencia')
  const [notes, setNotes] = useState('')

  // Form movimiento financiero manual
  const [txType, setTxType] = useState('egreso')
  const [txAbonoOrderId, setTxAbonoOrderId] = useState('')
  const [txBucket, setTxBucket] = useState('inversion')
  const [txMethod, setTxMethod] = useState('transferencia')
  const [txAmount, setTxAmount] = useState('')
  const [txDesc, setTxDesc] = useState('')
  const [txSearch, setTxSearch] = useState('')

  // Animación GSAP de entrada desde arriba para el banner rojo de stock bajo
  useGSAP(
    () => {
      if (!stockAlertBanner || !stockBannerElRef.current) return
      gsap.fromTo(
        stockBannerElRef.current,
        { y: -46, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.38, ease: 'back.out(1.6)' }
      )
    },
    { dependencies: [stockAlertBanner] }
  )

  // Animación GSAP de entrada desde arriba para los avisos/toasts (4 segundos)
  useGSAP(
    () => {
      if (!toast || !toastBannerElRef.current) return
      gsap.fromTo(
        toastBannerElRef.current,
        { y: -42, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.36, ease: 'back.out(1.6)' }
      )
    },
    { dependencies: [toast] }
  )

  // Animación GSAP sofisticada y relajante al cambiar de sección (tab)
  useGSAP(
    () => {
      if (!mainRef.current) return
      const children = Array.from(mainRef.current.children).filter(
        (el) => !el.classList.contains('ios-glass-toast-slot')
      )
      if (children.length === 0) return
      gsap.fromTo(
        children,
        {
          opacity: 0,
          y: 14,
          scale: 0.99,
          force3D: true,
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.28,
          stagger: 0.03,
          ease: 'power3.out',
          force3D: true,
          clearProps: 'transform',
        }
      )
    },
    { dependencies: [tab] }
  )

  // Animación GSAP suave al desplegar el modal de Agendar Nuevo Pedido
  useGSAP(
    () => {
      if (!showNewOrder || !newOrderFormRef.current) return
      gsap.fromTo(
        newOrderFormRef.current,
        { opacity: 0, y: 20, scale: 0.96, force3D: true },
        { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'power3.out', force3D: true, clearProps: 'transform' }
      )
    },
    { dependencies: [showNewOrder] }
  )

  useEffect(() => {
    fetchCloudState(user.id)
      .then((cloud) => {
        if (cloud && !loadLocalState(user.id).pendingSync) {
          setState(cloud)
        }
      })
      .finally(() => {
        setCloudChecked(true)
      })
  }, [user.id])

  // Lanzar automáticamente el tutorial interactivo una sola vez en cuentas nuevas (después de permisos y tipo de emprendimiento)
  useEffect(() => {
    if (!cloudChecked || showPerms || !state.businessMode) return
    let alreadyDone = false
    try {
      alreadyDone = localStorage.getItem(`my_balance_tour_done_${user.id}`) === '1'
    } catch {
      alreadyDone = true
    }
    if (alreadyDone) return

    const isBrandNewAccount =
      state.orders.length === 0 &&
      Object.keys(state.products || {}).length === 0 &&
      Object.keys(state.materials || {}).length === 0 &&
      state.transactions.length === 0

    if (!isBrandNewAccount) {
      try {
        localStorage.setItem(`my_balance_tour_done_${user.id}`, '1')
      } catch {
        // ignore
      }
      return
    }

    const t = setTimeout(() => {
      setShowTutorial(true)
    }, 450)
    return () => clearTimeout(t)
  }, [cloudChecked, showPerms, state.businessMode, user.id, state.orders.length, state.products, state.materials, state.transactions.length])

  const quotaWarnedRef = useRef(false)
  const quotaFullNotifiedRef = useRef(false)

  useEffect(() => {
    saveLocalState(state, user.id)
    if (state.pendingSync && navigator.onLine) {
      syncStateToCloud(state, user.id).then((res) => {
        if (res?.ok) {
          setState((prev) => ({ ...prev, pendingSync: false }))
          if (res.totalBytes >= 400 * 1024 * 0.85 && !quotaWarnedRef.current) {
            quotaWarnedRef.current = true
            const pct = Math.round((res.totalBytes / (400 * 1024)) * 100)
            const msg = `Almacenamiento en la nube al ${pct}%. Descarga una copia de seguridad pronto.`
            notify(msg)
            sendSystemNotification(user.id, 'Nube casi llena', msg, 'cloud_quota')
          }
        } else if (res?.reason === 'quota_full' && !quotaFullNotifiedRef.current) {
          quotaFullNotifiedRef.current = true
          const msg = 'Nube llena (400 KB). Desde ahora tus nuevos datos se guardan en el celular.'
          notify(msg)
          sendSystemNotification(user.id, 'Nube llena · Guardado local', msg, 'cloud_full')
        }
      })
    }
  }, [state, user.id])

  useEffect(() => {
    const onOnline = () => {
      setState((prev) => {
        if (!prev.pendingSync) return prev
        syncStateToCloud(prev, user.id).then((res) => {
          if (res?.ok) setState((p) => ({ ...p, pendingSync: false }))
        })
        return prev
      })
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [user.id])

  const splitConfig = state.splitConfig || { inversionPct: 40, gananciaPct: 60 }

  // Materiales o productos (en modo Compro y vendo) con stock bajo (<= 30% de su cantidad suficiente)
  const lowMaterials = useMemo(() => {
    if (state.businessMode === 'resell') {
      return Object.values(state.products || {}).filter((p) => {
        const ref = Number(p.sufficientAmount) || 10
        return (Number(p.stock ?? 0) / ref) * 100 <= 30
      })
    }
    return Object.values(state.materials || {}).filter((m) => {
      const ref = Number(m.sufficientAmount) || Number(m.minAlert) || 10
      return (Number(m.stock) / ref) * 100 <= 30
    })
  }, [state.businessMode, state.materials, state.products])

  // Cálculo real de saldos: primero cubre la inversión del pedido, luego mano de obra y lo restante va a ganancia neta
  const balances = useMemo(() => {
    let inversionTransferencia = 0
    let inversionEfectivo = 0
    let manoObraTransferencia = 0
    let manoObraEfectivo = 0
    let gananciaTransferencia = 0
    let gananciaEfectivo = 0

    const invRemByOrderId = {}
    const invRemByKey = {}
    const laborRemByOrderId = {}
    const laborRemByKey = {}
    for (const o of state.orders) {
      const invCost = Math.max(0, Number(o.investmentCost) || 0)
      const laborCost = Math.max(0, Number(o.laborCost) || 0)
      invRemByOrderId[o.id] = invCost
      laborRemByOrderId[o.id] = laborCost
      const legacyKey = `${o.clientName}__${o.productName}`
      invRemByKey[legacyKey] = (invRemByKey[legacyKey] || 0) + invCost
      laborRemByKey[legacyKey] = (laborRemByKey[legacyKey] || 0) + laborCost
    }

    const chronological = [...state.transactions].reverse()
    for (const tx of chronological) {
      const sign = tx.type === 'ingreso' ? 1 : -1
      const isTransf = tx.method === 'transferencia' || tx.method === 'cuenta'
      const isOrderTx = tx.kind === 'Abono' || tx.kind === 'Pago'

      if (isOrderTx && tx.type === 'ingreso') {
        let invPart = 0
        let laborPart = 0
        if (tx.orderId && invRemByOrderId[tx.orderId] !== undefined) {
          invPart = Math.min(tx.amount, invRemByOrderId[tx.orderId])
          invRemByOrderId[tx.orderId] -= invPart
          const remAfterInv = tx.amount - invPart
          const availLabor = laborRemByOrderId[tx.orderId] || 0
          laborPart = Math.min(remAfterInv, availLabor)
          laborRemByOrderId[tx.orderId] = availLabor - laborPart
        } else {
          const baseProd = String(tx.productName || '').replace(/\s×\d+$/, '')
          const legacyKey = `${tx.clientName}__${baseProd}`
          const availInv = invRemByKey[legacyKey] || 0
          invPart = Math.min(tx.amount, availInv)
          invRemByKey[legacyKey] = availInv - invPart
          const remAfterInv = tx.amount - invPart
          const availLabor = laborRemByKey[legacyKey] || 0
          laborPart = Math.min(remAfterInv, availLabor)
          laborRemByKey[legacyKey] = availLabor - laborPart
        }
        const ganPart = Math.max(0, tx.amount - invPart - laborPart)
        if (isTransf) {
          inversionTransferencia += invPart
          manoObraTransferencia += laborPart
          gananciaTransferencia += ganPart
        } else {
          inversionEfectivo += invPart
          manoObraEfectivo += laborPart
          gananciaEfectivo += ganPart
        }
      } else {
        const targetBucket = tx.bucket || (tx.type === 'egreso' ? 'inversion' : 'ganancia')
        if (targetBucket === 'inversion') {
          if (isTransf) inversionTransferencia += sign * tx.amount
          else inversionEfectivo += sign * tx.amount
        } else if (targetBucket === 'mano_obra') {
          if (isTransf) manoObraTransferencia += sign * tx.amount
          else manoObraEfectivo += sign * tx.amount
        } else {
          if (isTransf) gananciaTransferencia += sign * tx.amount
          else gananciaEfectivo += sign * tx.amount
        }
      }
    }
    return {
      inversionTransferencia,
      inversionEfectivo,
      manoObraTransferencia,
      manoObraEfectivo,
      gananciaTransferencia,
      gananciaEfectivo,
    }
  }, [state.transactions, state.orders])

  const totalInversion = balances.inversionTransferencia + balances.inversionEfectivo
  const totalManoObra = balances.manoObraTransferencia + balances.manoObraEfectivo
  const totalGanancia = balances.gananciaTransferencia + balances.gananciaEfectivo

  const isPro =
    state.plan === 'pro' &&
    Boolean(state.planExpiresAt) &&
    new Date(state.planExpiresAt).getTime() > Date.now()

  const isTrial =
    state.plan === 'trial' &&
    Boolean(state.planExpiresAt) &&
    new Date(state.planExpiresAt).getTime() > Date.now()

  const requirePro = (featureName) => {
    if (isPro) return true
    vibrateSoft(10)
    notify(`${featureName} es exclusivo del Plan Pro`)
    setShowPlansModal(true)
    return false
  }

  const revertProFeatures = (prev) => {
    const prevTheme = prev.theme || DEFAULT_THEME
    const prevAvatar = String(prev.avatar || '')
    return {
      ...prev,
      plan: 'none',
      planExpiresAt: null,
      theme: {
        ...prevTheme,
        premiumEnabled: false,
        premiumId: null,
        customEnabled: false,
      },
      addons: {
        ...(prev.addons || {}),
        wholesale: false,
      },
      avatar:
        prevAvatar.startsWith('data:') || isProAvatarSrc(prev.avatar)
          ? defaultAvatarImg
          : prev.avatar,
      pendingSync: true,
    }
  }

  // Sincronizar catálogo público automáticamente con Supabase cuando cambian productos/imágenes
  useEffect(() => {
    if (!user?.id || String(user.id).startsWith('local-')) return
    const timer = setTimeout(() => {
      syncPublicCatalog({
        user,
        companyName: user.user_metadata?.company_name || 'My Balance',
        phone: user.user_metadata?.phone_number || user.phone || '',
        productsList: Object.values(state.products || {}),
        catalogImages: state.catalogImages || {},
        hiddenIds: state.catalogHidden || {},
        themeColor: state.theme?.primary || '#4f46e5',
      }).catch(() => {})
    }, 900)
    return () => clearTimeout(timer)
  }, [user, state.products, state.catalogImages, state.catalogHidden, state.theme?.primary])

  // Auto-expirar Plan Pro o Prueba gratuita al cumplirse el plazo
  useEffect(() => {
    if ((state.plan !== 'pro' && state.plan !== 'trial') || !state.planExpiresAt) return
    const msLeft = new Date(state.planExpiresAt).getTime() - Date.now()
    const wasTrial = state.plan === 'trial'
    const handleExpire = () => {
      setState(revertProFeatures)
      setScheduleViewMode('lista')
      setShowCatalogModal(false)
      setShowBalanceModal(false)
      notify(
        wasTrial
          ? 'Tu prueba gratuita de 15 días ha finalizado'
          : 'Tu Plan Pro de 30 días ha finalizado'
      )
    }
    if (msLeft <= 0) {
      handleExpire()
      return
    }
    const timer = setTimeout(handleExpire, Math.min(msLeft, 2147483647))
    return () => clearTimeout(timer)
  }, [state.plan, state.planExpiresAt])

  // Ícono de sincronización: gira 360° al terminar y desaparece
  useEffect(() => {
    let timer
    if (prevPendingSyncRef.current && !state.pendingSync) {
      setShowSyncDoneIcon(true)
      timer = setTimeout(() => setShowSyncDoneIcon(false), 950)
    }
    prevPendingSyncRef.current = state.pendingSync
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [state.pendingSync])

  // PillNav deslizante en barra lateral izquierda de PC
  useEffect(() => {
    const nav = sideNavRef.current
    const pill = sidePillRef.current
    if (!nav || !pill) return
    const activeBtn = nav.querySelector('.side-btn.active')
    if (!activeBtn) {
      pill.style.opacity = '0'
      return
    }
    pill.style.opacity = '1'
    pill.style.height = `${activeBtn.offsetHeight}px`
    pill.style.transform = `translate3d(0, ${activeBtn.offsetTop}px, 0)`
  }, [tab, state.businessMode, lowMaterials.length])

  const activeOrders = useMemo(
    () => state.orders.filter((o) => o.status !== 'entregado'),
    [state.orders]
  )

  const deliveredOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'entregado'),
    [state.orders]
  )

  const totalPorCobrar = useMemo(
    () => activeOrders.reduce((sum, o) => sum + Math.max(0, o.totalPrice - o.paidAmount), 0),
    [activeOrders]
  )

  const productsList = useMemo(() => Object.values(state.products), [state.products])
  const materialsList = useMemo(() => Object.values(state.materials), [state.materials])
  const wholesaleAddonEnabled = Boolean(state.addons?.wholesale)
  const isResellMode = state.businessMode === 'resell'

  // Directorio automático de clientes recurrentes (mezcla state.clients + pedidos previos)
  const knownClients = useMemo(() => {
    const map = {}
    for (const [k, c] of Object.entries(state.clients || {})) {
      if (c?.name) map[k] = { name: c.name, phone: c.phone || '' }
    }
    for (const o of state.orders) {
      const name = String(o.clientName || '').trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (!map[key]) map[key] = { name, phone: o.clientPhone || '' }
      else if (!map[key].phone && o.clientPhone) map[key].phone = o.clientPhone
    }
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name))
  }, [state.clients, state.orders])

  // Notificación real para entregas programadas hoy
  useEffect(() => {
    if (activeOrders.length > 0) {
      checkTodayDeliveryAlerts(user.id, activeOrders)
    }
  }, [user.id, activeOrders])

  const getEffectiveUnitPrice = (product, qty = 1) => {
    const basePrice = Number(product?.price) || 0
    if (!product) {
      return { unitPrice: basePrice, priceMode: 'normal' }
    }
    if (wholesaleAddonEnabled) {
      const minQty = Number(product.wholesaleMinQty) || 0
      const whPrice = Number(product.wholesalePrice) || 0
      if (minQty > 0 && whPrice > 0 && qty >= minQty) {
        return { unitPrice: whPrice, priceMode: 'wholesale' }
      }
    }
    if (product.discountEnabled && Number(product.discountPrice) > 0) {
      return { unitPrice: Number(product.discountPrice), priceMode: 'discount' }
    }
    return { unitPrice: basePrice, priceMode: 'normal' }
  }

  // Crear pedido (1 o varios productos) con UN SOLO movimiento de abono + alerta real de stock bajo
  const handleCreateOrder = (e) => {
    e.preventDefault()
    vibrateSoft(10)
    const chosenId = productId || productsList[0]?.id
    const rawItems =
      orderCart.length > 0
        ? orderCart
        : chosenId && state.products[chosenId]
        ? [{ productId: chosenId, quantity: Math.max(1, Math.floor(Number(orderQty) || 1)) }]
        : []

    if (!clientName.trim() || rawItems.length === 0) {
      notify(isResellMode ? 'Primero agrega un producto en Inventario' : 'Primero agrega un producto en la sección Productos')
      return
    }

    let total = 0
    let invTarget = 0
    let laborTarget = 0
    const normalizedItems = []
    const recipeUsed = {}
    const updatedMaterials = { ...state.materials }
    const updatedProducts = { ...state.products }
    const newlyLowNames = []

    for (const entry of rawItems) {
      const prod = updatedProducts[entry.productId]
      if (!prod) continue
      const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1))
      const { unitPrice } = getEffectiveUnitPrice(prod, qty)
      const subtotal = unitPrice * qty
      total += subtotal
      invTarget += (Number(prod.investmentCost) || 0) * qty
      laborTarget += (Number(prod.laborCost) || 0) * qty
      normalizedItems.push({
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unitPrice,
        subtotal,
        unitHours: Number(prod.durationHours) || (isResellMode ? 0.5 : 5),
      })
      if (isResellMode) {
        const prevStock = Number(prod.stock) || 0
        const nextStock = Math.max(0, prevStock - qty)
        updatedProducts[prod.id] = {
          ...prod,
          stock: nextStock,
        }
        const ref = Number(prod.sufficientAmount) || 10
        if ((nextStock / ref) * 100 <= 30) {
          newlyLowNames.push(`${prod.name} (${nextStock} uds)`)
        }
      } else {
        for (const [matId, matQty] of Object.entries(prod.recipe || {})) {
          const consumed = Number(matQty) * qty
          recipeUsed[matId] = (recipeUsed[matId] || 0) + consumed
          if (updatedMaterials[matId]) {
            const prevStock = Number(updatedMaterials[matId].stock) || 0
            const nextStock = Math.max(0, prevStock - consumed)
            updatedMaterials[matId] = {
              ...updatedMaterials[matId],
              stock: nextStock,
            }
          }
        }
      }
    }

    if (normalizedItems.length === 0) {
      notify('Selecciona al menos un producto válido')
      return
    }

    // Detectar insumos que quedaron en stock bajo (<= 30%) para disparar alerta real
    for (const matId of Object.keys(recipeUsed)) {
      const mat = updatedMaterials[matId]
      if (!mat) continue
      const ref = Number(mat.sufficientAmount) || Number(mat.minAlert) * 2 || 100
      if ((Number(mat.stock) / ref) * 100 <= 30) {
        newlyLowNames.push(`${mat.name} (${mat.stock} ${mat.unit})`)
      }
    }

    const firstItem = normalizedItems[0]
    const totalQtySum = normalizedItems.reduce((s, it) => s + it.quantity, 0)
    const summaryLabel =
      normalizedItems.length === 1
        ? firstItem.productName
        : normalizedItems.map((it) => `${it.productName}${it.quantity > 1 ? ` ×${it.quantity}` : ''}`).join(' + ')
    const txProdLabel =
      normalizedItems.length === 1
        ? firstItem.quantity > 1
          ? `${firstItem.productName} ×${firstItem.quantity}`
          : firstItem.productName
        : summaryLabel

    const rawPaid = depositMode === 'inversion' ? invTarget : Math.max(0, Number(deposit) || 0)
    const paid = Math.min(total, rawPaid)
    const orderId = `ord_${Date.now()}`

    const newTxs = []
    if (paid > 0) {
      const ref = generateCustomReference(firstItem.productName)
      newTxs.push({
        id: ref,
        reference: ref,
        orderId,
        date: new Date().toISOString(),
        type: 'ingreso',
        kind: 'Abono',
        unified: true,
        method: paymentMethod,
        amount: paid,
        clientName: clientName.trim(),
        productName: txProdLabel,
        title: `Abono · ${txProdLabel} — ${clientName.trim()}`,
        desc: `Abono · ${txProdLabel} — ${clientName.trim()}`,
      })
    }

    const cleanName = clientName.trim()
    const rawDigits = String(clientPhone || '').replace(/\D/g, '')
    const cleanPhone = rawDigits ? `${clientCountryCode}${rawDigits}` : ''
    const clientKey = cleanName.toLowerCase()
    const maxQueue = state.orders.reduce((m, o) => Math.max(m, o.queueIndex || 0), 0)
    const newOrder = {
      id: orderId,
      clientName: cleanName,
      clientPhone: cleanPhone,
      productId: firstItem.productId,
      productName: summaryLabel,
      quantity: normalizedItems.length === 1 ? firstItem.quantity : totalQtySum,
      items: normalizedItems,
      recipeUsed,
      totalPrice: total,
      investmentCost: invTarget,
      laborCost: laborTarget,
      paidAmount: paid,
      status: 'pendiente',
      queueIndex: maxQueue + 1,
      priority: Boolean(orderPriority),
      maxDeliveryDate: orderPriority ? orderMaxDate : '',
      manualStartAt: useCustomStartDate && customStartAt ? new Date(customStartAt).toISOString() : null,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    }

    setState((prev) => {
      const prevClient = prev.clients?.[clientKey] || {}
      return {
        ...prev,
        orders: recalculateQueue([...prev.orders, newOrder], updatedProducts, prev.workSchedule),
        materials: updatedMaterials,
        products: updatedProducts,
        transactions: [...newTxs, ...prev.transactions],
        clients: {
          ...(prev.clients || {}),
          [clientKey]: {
            name: cleanName,
            phone: cleanPhone || prevClient.phone || '',
            updatedAt: new Date().toISOString(),
          },
        },
        pendingSync: true,
      }
    })

    setClientName('')
    setClientPhone('')
    setOrderCart([])
    setDeposit('')
    setDepositMode('inversion')
    setOrderQty('1')
    setUseCustomStartDate(false)
    setCustomStartAt('')
    setOrderPriority(false)
    setOrderMaxDate('')
    setNotes('')
    setShowNewOrder(false)

    if (newlyLowNames.length > 0) {
      const msg = newlyLowNames.join(' · ')
      triggerStockBanner(msg)
      sendSystemNotification(user.id, 'Alerta de inventario bajo', msg, 'low_stock')
    } else {
      triggerEdgeFlash('green')
      notify('Pedido agendado en cola')
    }
  }

  const handleSaveReschedule = (orderId) => {
    if (!rescheduleValue) return
    vibrateSoft(10)
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, manualStartAt: new Date(rescheduleValue).toISOString() } : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products, prev.workSchedule),
      pendingSync: true,
    }))
    setRescheduleId(null)
    notify('Cronograma actualizado')
  }

  // Cobrar saldo restante con UN SOLO movimiento de pago
  const handleCompletePayment = (order, method = 'transferencia') => {
    vibrateSoft(10)
    const remaining = order.totalPrice - order.paidAmount
    if (remaining <= 0) return

    const ref = generateCustomReference(order.productName)
    const newTx = {
      id: ref,
      reference: ref,
      orderId: order.id,
      date: new Date().toISOString(),
      type: 'ingreso',
      kind: 'Pago',
      unified: true,
      method,
      amount: remaining,
      clientName: order.clientName,
      productName: order.productName,
      title: `Pago · ${order.productName} — ${order.clientName}`,
      desc: `Pago · ${order.productName} — ${order.clientName}`,
    }

    const updatedOrders = state.orders.map((o) =>
      o.id === order.id ? { ...o, paidAmount: o.totalPrice } : o
    )

    setState((prev) => ({
      ...prev,
      orders: updatedOrders,
      transactions: [newTx, ...prev.transactions],
      pendingSync: true,
    }))
    triggerEdgeFlash('green')
    notify('Pago restante registrado')
  }

  const handleMarkDelivered = (orderId, forceSkipCheck = false) => {
    vibrateSoft(10)
    const target = state.orders.find((o) => o.id === orderId)
    if (!target) return
    const pending = Math.max(0, Number(target.totalPrice || 0) - Number(target.paidAmount || 0))
    if (!forceSkipCheck && pending > 0) {
      setDeliverWarnOrder(target)
      return
    }
    const nowIso = new Date().toISOString()
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, status: 'entregado', deliveredAt: nowIso } : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products, prev.workSchedule),
      pendingSync: true,
    }))
    triggerEdgeFlash('green')
    notify('Pedido marcado como entregado')
  }

  const handleToggleOrderPriority = (order, nextPriority, maxDate = '') => {
    vibrateSoft(10)
    const updated = state.orders.map((o) =>
      o.id === order.id
        ? { ...o, priority: nextPriority, maxDeliveryDate: nextPriority ? maxDate : '' }
        : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products, prev.workSchedule),
      pendingSync: true,
    }))
    if (nextPriority) {
      setPriorityToastId(order.id)
      setTimeout(() => setPriorityToastId(null), 2200)
    }
    notify(nextPriority ? 'Pedido marcado como prioritario' : 'Prioridad retirada')
  }

  const handleConfirmDeleteOrder = () => {
    if (!orderToDelete) return
    vibrateSoft(12)
    const target = orderToDelete
    setState((prev) => {
      const remainingOrders = prev.orders.filter((o) => o.id !== target.id)
      const restoredMaterials = { ...prev.materials }
      const restoredProducts = { ...prev.products }
      if (prev.businessMode === 'resell') {
        const itemsList =
          Array.isArray(target.items) && target.items.length > 0
            ? target.items
            : [{ productId: target.productId, quantity: target.quantity || 1 }]
        for (const it of itemsList) {
          if (restoredProducts[it.productId]) {
            restoredProducts[it.productId] = {
              ...restoredProducts[it.productId],
              stock: Number(restoredProducts[it.productId].stock || 0) + Number(it.quantity || 1),
            }
          }
        }
      } else {
        const recipe = target.recipeUsed || prev.products[target.productId]?.recipe || {}
        for (const [matId, qty] of Object.entries(recipe)) {
          if (restoredMaterials[matId]) {
            restoredMaterials[matId] = {
              ...restoredMaterials[matId],
              stock: Number(restoredMaterials[matId].stock || 0) + Number(qty || 0),
            }
          }
        }
      }
      const filteredTxs = prev.transactions.filter((tx) => {
        if (tx.orderId) return tx.orderId !== target.id
        const sameClient = tx.clientName === target.clientName
        const sameProduct = tx.productName === target.productName
        const isOrderTx = tx.kind === 'Abono' || tx.kind === 'Pago'
        return !(sameClient && sameProduct && isOrderTx)
      })
      return {
        ...prev,
        orders: recalculateQueue(remainingOrders, restoredProducts, prev.workSchedule),
        materials: restoredMaterials,
        products: restoredProducts,
        transactions: filteredTxs,
        pendingSync: true,
      }
    })
    setOrderToDelete(null)
    triggerEdgeFlash('red')
    notify('Pedido y registros asociados eliminados')
  }

  const handleRestock = (matId, customQty) => {
    vibrateSoft(10)
    const mat = state.materials[matId]
    if (!mat) return
    const addAmount = customQty !== undefined ? Number(customQty) : Number(mat.restockAmount) || 1
    if (addAmount <= 0) return
    setState((prev) => ({
      ...prev,
      materials: {
        ...prev.materials,
        [matId]: { ...mat, stock: Number(mat.stock) + addAmount },
      },
      pendingSync: true,
    }))
    notify(`+${addAmount} ${mat.unit} agregados a ${mat.name}`)
  }

  const handleAddTransaction = (e) => {
    e.preventDefault()
    vibrateSoft(10)
    const amount = Number(txAmount)
    if (!amount) return

    if (txType === 'abono') {
      const targetOrder = activeOrders.find((o) => o.id === txAbonoOrderId)
      if (!targetOrder) {
        notify('Selecciona la persona que realiza el abono')
        return
      }
      const concept = `Abono · ${targetOrder.clientName} (${targetOrder.productName})`
      const ref = generateCustomReference(concept)
      const newTx = {
        id: ref,
        reference: ref,
        date: new Date().toISOString(),
        type: 'ingreso',
        bucket: txBucket,
        kind: 'Abono',
        unified: true,
        method: txMethod,
        amount,
        title: concept,
        desc: concept,
        orderId: targetOrder.id,
      }
      setState((prev) => ({
        ...prev,
        transactions: [newTx, ...prev.transactions],
        orders: (prev.orders || []).map((o) => {
          if (o.id !== targetOrder.id) return o
          const prevPaid = Number(o.paidAmount) || 0
          return {
            ...o,
            paidAmount: prevPaid + amount,
          }
        }),
        pendingSync: true,
      }))
      setTxAmount('')
      setTxAbonoOrderId('')
      notify(`Abono de ${formatCOP(amount)} registrado a ${targetOrder.clientName}`)
      return
    }

    if (!txDesc.trim()) return
    const ref = generateCustomReference(txDesc.trim())
    const newTx = {
      id: ref,
      reference: ref,
      date: new Date().toISOString(),
      type: txType,
      bucket: txBucket,
      kind: txType === 'ingreso' ? 'Ingreso' : 'Egreso',
      unified: true,
      method: txMethod,
      amount,
      title: txDesc.trim(),
      desc: txDesc.trim(),
    }
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      pendingSync: true,
    }))
    setTxAmount('')
    setTxDesc('')
    notify('Movimiento registrado')
  }

  // Guardar insumo (nuevo o editado)
  const handleSaveMaterial = (e) => {
    e.preventDefault()
    vibrateSoft(10)
    if (!materialModal?.name?.trim()) return
    const id = materialModal.id || `mat_${Date.now()}`
    const nextMat = {
      id,
      name: materialModal.name.trim(),
      unit: materialModal.unit || 'uds',
      desc: (materialModal.desc || '').trim(),
      stock: Number(materialModal.stock) || 0,
      sufficientAmount: Math.max(1, Number(materialModal.sufficientAmount) || 10),
      restockAmount: Math.max(1, Number(materialModal.restockAmount) || 1),
    }
    setState((prev) => ({
      ...prev,
      materials: { ...prev.materials, [id]: nextMat },
      pendingSync: true,
    }))
    setMaterialModal(null)
    notify('Insumo guardado')
  }

  // Guardar producto (nuevo o editado)
  const handleSaveProduct = (e) => {
    e.preventDefault()
    vibrateSoft(10)
    if (!productModal?.name?.trim() || !Number(productModal.price)) return
    const id = productModal.id || `prod_${Date.now()}`
    const cleanRecipe = {}
    for (const [k, v] of Object.entries(productModal.recipe || {})) {
      if (Number(v) > 0) cleanRecipe[k] = Number(v)
    }
    const nextProd = {
      id,
      name: productModal.name.trim(),
      desc: String(productModal.desc || '').trim(),
      price: Number(productModal.price) || 0,
      investmentCost: Number(productModal.investmentCost) || 0,
      laborCost: Number(productModal.laborCost) || 0,
      durationHours: isResellMode ? 0 : Number(productModal.durationHours) || 5,
      unit: isResellMode ? (productModal.unit || 'uds') : undefined,
      stock: productModal.stock !== undefined && productModal.stock !== '' ? Math.max(0, Number(productModal.stock) || 0) : Number(state.products[id]?.stock ?? 0),
      sufficientAmount:
        productModal.sufficientAmount !== undefined && productModal.sufficientAmount !== ''
          ? Math.max(1, Number(productModal.sufficientAmount) || 10)
          : Number(state.products[id]?.sufficientAmount ?? 10),
      restockAmount:
        productModal.restockAmount !== undefined && productModal.restockAmount !== ''
          ? Math.max(1, Number(productModal.restockAmount) || 5)
          : Number(state.products[id]?.restockAmount ?? 5),
      wholesaleMinQty: Number(productModal.wholesaleMinQty) || 0,
      wholesalePrice: Number(productModal.wholesalePrice) || 0,
      discountEnabled: Boolean(productModal.discountEnabled),
      discountPrice: Number(productModal.discountPrice) || 0,
      recipe: isResellMode ? {} : cleanRecipe,
    }
    setState((prev) => ({
      ...prev,
      products: { ...prev.products, [id]: nextProd },
      pendingSync: true,
    }))
    setProductModal(null)
    notify('Producto guardado')
  }

  const handleDeleteMaterial = (matId) => {
    vibrateSoft(10)
    setState((prev) => {
      const nextMats = { ...prev.materials }
      delete nextMats[matId]
      return {
        ...prev,
        materials: nextMats,
        pendingSync: true,
      }
    })
    notify('Insumo eliminado')
  }

  const handleDeleteProduct = (prodId) => {
    vibrateSoft(10)
    setState((prev) => {
      const nextProds = { ...prev.products }
      delete nextProds[prodId]
      return {
        ...prev,
        products: nextProds,
        pendingSync: true,
      }
    })
    notify('Producto eliminado')
  }

  const handleDeleteClient = (clientNameToRemove) => {
    const key = String(clientNameToRemove || '').trim().toLowerCase()
    if (!key) return
    vibrateSoft(10)
    setState((prev) => {
      const nextClients = { ...(prev.clients || {}) }
      delete nextClients[key]
      return {
        ...prev,
        clients: nextClients,
        hiddenClients: { ...(prev.hiddenClients || {}), [key]: true },
        pendingSync: true,
      }
    })
    notify(`Cliente "${clientNameToRemove}" eliminado del listado`)
  }

  const handleResetAccount = () => {
    vibrateSoft(14)
    setState((prev) => ({
      ...prev,
      orders: [],
      materials: {},
      products: {},
      transactions: [],
      clients: {},
      hiddenClients: {},
      calendarNotes: {},
      splitConfig: { inversionPct: 40, gananciaPct: 60 },
      pendingSync: true,
    }))
    setTab('panel')
    notify('Cuenta restablecida en 0')
  }

  const handleDeleteAccount = async () => {
    vibrateSoft(16)
    try {
      if (navigator.onLine && !user.isOffline && supabase && user?.id && !user.id.startsWith('local-')) {
        // 1. Llamar primero la función RPC delete_own_account mientras el JWT sigue vigente
        const { error: rpcErr } = await supabase.rpc('delete_own_account')

        // 2. Respaldo solo si la RPC falló o no existe
        if (rpcErr) {
          await supabase.from('mybalance_state').upsert(
            {
              id: user.id,
              data: {},
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' },
          )
          await supabase.from('mybalance_state').delete().eq('id', user.id)
          await supabase
            .from('usuarios_registrados')
            .update({
              correo: null,
              telefono: null,
              nombre: null,
              nombre_usuario: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', user.id)
          await supabase.from('usuarios_registrados').delete().eq('id', user.id)
          await supabase.auth.updateUser({
            data: {
              phone_number: null,
              company_name: null,
              username: null,
              first_name: null,
              last_name: null,
            },
          })
        }
      }
    } catch {
      // continuar limpieza local
    }
    try {
      const keysToRemove = []
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.includes(user.id)) keysToRemove.push(k)
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k))
      const rawOffline = localStorage.getItem('my_balance_offline_accounts')
      if (rawOffline) {
        const list = JSON.parse(rawOffline)
        if (Array.isArray(list)) {
          localStorage.setItem(
            'my_balance_offline_accounts',
            JSON.stringify(list.filter((a) => a.id !== user.id))
          )
        }
      }
    } catch {
      // ignore
    }
    notify('Cuenta y datos eliminados')
    onSignOut()
  }

  const workSchedule = { ...DEFAULT_WORK_SCHEDULE, ...(state.workSchedule || {}) }
  const isMilitary = Boolean(workSchedule.militaryTime)

  const handleSaveSchedule = (e) => {
    e.preventDefault()
    vibrateSoft(10)
    if (!scheduleModal) return
    const startH = Math.min(23, Math.max(0, Number(scheduleModal.startHour) || 7))
    const endH = Math.min(24, Math.max(startH + 1, Number(scheduleModal.endHour) || 24))
    const bStart = Math.min(endH, Math.max(startH, Number(scheduleModal.breakStartHour) || 12))
    const bEnd = Math.min(endH, Math.max(bStart, Number(scheduleModal.breakEndHour) || 14))
    const hStart = Math.min(23, Math.max(0, Number(scheduleModal.holidayStartHour ?? 9)))
    const hEnd = Math.min(24, Math.max(hStart + 1, Number(scheduleModal.holidayEndHour ?? 13)))
    const workDays =
      Array.isArray(scheduleModal.workDays) && scheduleModal.workDays.length > 0
        ? scheduleModal.workDays
        : [1, 2, 3, 4, 5, 6]
    const holidays = Array.isArray(scheduleModal.holidays) ? scheduleModal.holidays : []

    const nextSched = {
      militaryTime: Boolean(scheduleModal.militaryTime),
      startHour: startH,
      breakStartHour: bStart,
      breakEndHour: bEnd,
      endHour: endH,
      workDays,
      holidays,
      holidayWorks: Boolean(scheduleModal.holidayWorks),
      holidayStartHour: hStart,
      holidayEndHour: hEnd,
    }
    setState((prev) => ({
      ...prev,
      workSchedule: nextSched,
      orders: recalculateQueue(prev.orders, prev.products, nextSched),
      pendingSync: true,
    }))
    setScheduleModal(null)
    notify('Horario de trabajo actualizado')
  }

  // Guardar porcentaje vinculado de Inversión / Ganancia (suma = 100%)
  const handleSaveBoxPercentage = (e) => {
    e.preventDefault()
    vibrateSoft(10)
    const val = Math.min(100, Math.max(0, Number(boxPctInput) || 0))
    const nextSplit =
      activeBoxModal === 'inversion'
        ? { inversionPct: val, gananciaPct: 100 - val }
        : { inversionPct: 100 - val, gananciaPct: val }

    setState((prev) => ({
      ...prev,
      splitConfig: nextSplit,
      pendingSync: true,
    }))
    setActiveBoxModal(null)
    notify(`Distribución actualizada: Inversión ${nextSplit.inversionPct}% · Ganancia ${nextSplit.gananciaPct}%`)
  }

  const navItems = [
    { id: 'panel', label: 'Panel', icon: 'panel' },
    { id: 'produccion', label: 'Producción', icon: 'prod' },
    { id: 'finanzas', label: 'Finanzas', icon: 'fin' },
    { id: 'inventario', label: 'Inventario', icon: 'inv', dot: lowMaterials.length > 0, badgeCount: lowMaterials.length },
    ...(!isResellMode ? [{ id: 'productos', label: 'Productos', icon: 'prod2' }] : []),
    { id: 'configuracion', label: 'Configuración', icon: 'config' },
  ]

  const meta = user?.user_metadata || {}
  const displayName =
    [meta.first_name, meta.last_name].filter(Boolean).join(' ') ||
    meta.full_name ||
    meta.name ||
    meta.username ||
    'Mi Cuenta'
  const currentAvatar = state.avatar || defaultAvatarImg || '/logo.png'

  const getShortTxLabel = (tx) => {
    if (tx.title) return tx.title
    if (tx.clientName && tx.productName) {
      const prefix = tx.desc?.toLowerCase().includes('abono') ? 'Abono' : 'Pago'
      return `${prefix} · ${tx.productName} — ${tx.clientName}`
    }
    return tx.desc
  }

  const scheduleSummaryText =
    workSchedule.breakEndHour > workSchedule.breakStartHour
      ? `${formatHourLabel(workSchedule.startHour, isMilitary)}–${formatHourLabel(workSchedule.breakStartHour, isMilitary)} y ${formatHourLabel(workSchedule.breakEndHour, isMilitary)}–${formatHourLabel(workSchedule.endHour, isMilitary)}`
      : `${formatHourLabel(workSchedule.startHour, isMilitary)}–${formatHourLabel(workSchedule.endHour, isMilitary)}`

  const renderOrderTimeline = () => (
    <div className="card" data-tour="card-cronograma">
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h3 className="card-title">Cronograma Automático de Producción</h3>
          <div className="card-sub">
            Horario {scheduleSummaryText}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className={`chip-option ${scheduleViewMode === 'lista' ? 'active' : ''}`}
            style={{ padding: '4px 10px', fontSize: 11 }}
            onClick={() => {
              vibrateSoft(6)
              setScheduleViewMode('lista')
            }}
          >
            Lista
          </button>
          <ProLockedWrap
            locked={!isPro}
            onLockedClick={() => requirePro('La Vista Gantt')}
            inline
            style={{ borderRadius: 999 }}
          >
            <button
              type="button"
              className={`chip-option ${scheduleViewMode === 'gantt' ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => {
                if (!requirePro('La Vista Gantt')) return
                vibrateSoft(6)
                setScheduleViewMode('gantt')
              }}
            >
              Gantt
            </button>
          </ProLockedWrap>
          <button
            type="button"
            className="icon-pencil-btn"
            title="Editar horario de trabajo"
            onClick={() => {
              vibrateSoft(8)
              setScheduleModal({
                ...DEFAULT_WORK_SCHEDULE,
                ...workSchedule,
                workDays: Array.isArray(workSchedule.workDays) ? [...workSchedule.workDays] : [1, 2, 3, 4, 5, 6],
                holidays: Array.isArray(workSchedule.holidays) ? [...workSchedule.holidays] : [],
              })
              setHolidayDateInput('')
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
        </div>
      </div>

      {activeOrders.length === 0 ? (
        <div className="muted" style={{ padding: '24px 0', textAlign: 'center' }}>
          No hay pedidos activos. Toca el botón de <strong>Nuevo pedido</strong> para comenzar.
        </div>
      ) : scheduleViewMode === 'gantt' ? (
        (() => {
          const minMs = Math.min(...activeOrders.map((o) => new Date(o.startAt).getTime()))
          const maxMs = Math.max(...activeOrders.map((o) => new Date(o.endAt).getTime()))
          const startDay = new Date(minMs)
          startDay.setHours(0, 0, 0, 0)
          const endDay = new Date(maxMs)
          endDay.setHours(23, 59, 59, 999)

          const days = []
          const cur = new Date(startDay)
          while (cur <= endDay) {
            days.push(new Date(cur))
            cur.setDate(cur.getDate() + 1)
          }
          while (days.length < 4) {
            const next = new Date(days[days.length - 1])
            next.setDate(next.getDate() + 1)
            days.push(next)
          }

          const dayColWidth = 76
          const trackWidth = days.length * dayColWidth
          const timelineStartMs = days[0].getTime()
          const timelineTotalMs = days.length * 86400000
          const colors = ['#10b981', '#5b5ce6', '#f59e0b', '#0ea5e9', '#ec4899']

          return (
            <div className="gantt-scroll">
              <div className="gantt-board" style={{ width: 118 + trackWidth }}>
                <div className="gantt-header">
                  <div className="gantt-sticky-col gantt-header-cell">Pedido</div>
                  <div className="gantt-days-row" style={{ width: trackWidth }}>
                    {days.map((d) => (
                      <div key={d.toISOString()} className="gantt-day-col" style={{ width: dayColWidth }}>
                        {d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                      </div>
                    ))}
                  </div>
                </div>

                {activeOrders.map((order, idx) => {
                  const sMs = new Date(order.startAt).getTime()
                  const eMs = new Date(order.endAt).getTime()
                  const leftPx = Math.max(0, ((sMs - timelineStartMs) / timelineTotalMs) * trackWidth)
                  const widthPx = Math.max(26, ((eMs - sMs) / timelineTotalMs) * trackWidth)
                  return (
                    <div className="gantt-grid-row" key={order.id}>
                      <div className="gantt-sticky-col gantt-order-label" title={`${order.clientName} — ${order.productName}${order.quantity > 1 ? ` ×${order.quantity}` : ''}`}>
                        <strong>{order.clientName}</strong>
                        <span>{order.productName}{order.quantity > 1 ? ` ×${order.quantity}` : ''}</span>
                      </div>
                      <div
                        className="gantt-grid-track"
                        style={{
                          width: trackWidth,
                          backgroundSize: `${dayColWidth}px 100%`,
                        }}
                      >
                        <div
                          className="gantt-bar"
                          title={`${order.clientName} · ${order.productName} (${formatDateTime(order.startAt, isMilitary)} → ${formatDateTime(order.endAt, isMilitary)})`}
                          style={{
                            left: `${leftPx}px`,
                            width: `${Math.min(trackWidth - leftPx, widthPx)}px`,
                            background: colors[idx % colors.length],
                          }}
                        >
                          {order.productName}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()
      ) : (
        <div className="timeline">
          {activeOrders.map((order, idx) => {
            const product = state.products[order.productId]
            const pendingPay = order.totalPrice - order.paidAmount
            const dotColor = idx === 0 ? '#10b981' : idx === 1 ? '#5b5ce6' : '#9ca3af'
            const prevName = idx > 0 ? activeOrders[idx - 1].clientName : null

            return (
              <div className="tl-item" key={order.id}>
                <span className="tl-dot" style={{ background: dotColor }} />
                <div className="row-between" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>
                      {order.clientName} — {order.productName}{order.quantity > 1 ? ` ×${order.quantity}` : ''}
                    </strong>
                    <div className="muted" style={{ fontSize: 12, marginTop: 3, lineHeight: 1.45 }}>
                      <div>
                        <strong>Duración:</strong>{' '}
                        {formatDurationHours(
                          order.totalDurationHours || (product ? product.durationHours * (order.quantity || 1) : 5)
                        )}
                      </div>
                      {(() => {
                        const recipeMap =
                          order.recipeUsed && Object.keys(order.recipeUsed).length > 0
                            ? order.recipeUsed
                            : Object.fromEntries(
                                Object.entries(product?.recipe || {}).map(([k, v]) => [
                                  k,
                                  Number(v) * (order.quantity || 1),
                                ])
                              )
                        const recipeEntries = Object.entries(recipeMap).filter(([, qty]) => Number(qty) > 0)
                        if (recipeEntries.length === 0) return null
                        return (
                          <div>
                            <strong>Insumos:</strong>{' '}
                            {recipeEntries
                              .map(([matId, qty]) => {
                                const mat = state.materials[matId]
                                return mat ? `${qty} ${mat.unit} ${mat.name}` : `${qty} ${matId}`
                              })
                              .join(', ')}
                          </div>
                        )
                      })()}
                      <div>
                        <strong>Fecha de inicio:</strong> {formatDateTime(order.startAt, isMilitary)}
                      </div>
                      <div>
                        <strong>Fecha de entrega:</strong> {formatDateTime(order.endAt, isMilitary)}
                      </div>
                      {order.priority && order.maxDeliveryDate && (
                        <div style={{ color: 'var(--primary)', fontWeight: 700 }}>
                          Entrega máxima: {order.maxDeliveryDate}
                        </div>
                      )}
                    </div>
                    {order.notes && (
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                        Nota: {order.notes}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
                    {priorityToastId === order.id && (
                      <span className="priority-slide-pill">Pedido prioritario</span>
                    )}
                    <ProLockedWrap
                      locked={!isPro && !order.priority}
                      onLockedClick={() => requirePro('Los pedidos prioritarios')}
                      inline
                      style={{ borderRadius: 999 }}
                    >
                      <button
                        type="button"
                        className={`priority-icon-btn ${order.priority ? 'active' : ''}`}
                        title={order.priority ? 'Quitar prioridad' : 'Marcar como prioritario'}
                        aria-label={order.priority ? 'Quitar prioridad' : 'Marcar como prioritario'}
                        onClick={() => {
                          if (order.priority) {
                            handleToggleOrderPriority(order, false, '')
                          } else {
                            if (!requirePro('Los pedidos prioritarios')) return
                            setPriorityModalOrder(order)
                            setPriorityModalDate(order.maxDeliveryDate || '')
                          }
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill={order.priority ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                      </button>
                    </ProLockedWrap>
                    <span className={`badge ${idx === 0 ? 'badge-success' : 'badge-primary'}`}>
                      {idx === 0 ? 'En proceso' : `Tras ${prevName}`}
                    </span>
                    <button
                      type="button"
                      className="btn-minus"
                      title="Eliminar pedido"
                      aria-label="Eliminar pedido"
                      onClick={() => {
                        vibrateSoft(8)
                        setOrderToDelete(order)
                      }}
                    >
                      −
                    </button>
                  </div>
                </div>

                {rescheduleId === order.id ? (
                  <div style={{ marginTop: 8, background: 'var(--surface-sub)', padding: 10, borderRadius: 10 }}>
                    <input
                      type="datetime-local"
                      className="input"
                      value={rescheduleValue}
                      onChange={(e) => setRescheduleValue(e.target.value)}
                    />
                    <div className="row-between" style={{ marginTop: 8 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => setRescheduleId(null)}>
                        Cancelar
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => handleSaveReschedule(order.id)}>
                        Guardar fecha
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        vibrateSoft(8)
                        setRescheduleId(order.id)
                        setRescheduleValue(order.startAt.slice(0, 16))
                      }}
                    >
                      Reprogramar inicio
                    </button>
                    {pendingPay > 0 && (
                      <button className="btn btn-outline btn-sm" onClick={() => handleCompletePayment(order, 'transferencia')}>
                        Cobrar {formatCOP(pendingPay)}
                      </button>
                    )}
                    <button className="btn btn-primary btn-sm" onClick={() => handleMarkDelivered(order.id)}>
                      Entregado ✓
                    </button>
                    {(() => {
                      const rawPhone =
                        order.clientPhone ||
                        state.clients?.[String(order.clientName || '').trim().toLowerCase()]?.phone ||
                        ''
                      const cleanPhone = String(rawPhone).replace(/\D/g, '')
                      if (cleanPhone.length < 7) return null
                      const waText = `Hola ${order.clientName}, tu pedido (${order.productName}) está programado para entrega el ${formatDateTime(order.endAt, isMilitary)}.${pendingPay > 0 ? ` Saldo pendiente: ${formatCOP(pendingPay)}.` : ''}`
                      return (
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline btn-sm"
                          style={{ textDecoration: 'none', color: 'var(--success-text)' }}
                        >
                          WhatsApp
                        </a>
                      )
                    })()}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )

  const renderInventoryPanel = () => {
    if (isResellMode) {
      return (
        <div className="card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <div>
              <h3 className="card-title">Inventario de Productos</h3>
              <div className="card-sub">Toca un producto para editarlo o reponer unidades</div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              data-tour="btn-add-material"
              onClick={() => {
                vibrateSoft(10)
                setProductModal({
                  id: null,
                  name: '',
                  desc: '',
                  price: '',
                  investmentCost: '',
                  laborCost: '',
                  durationHours: '0.5',
                  unit: 'uds',
                  stock: '',
                  sufficientAmount: '',
                  restockAmount: '',
                  recipe: {},
                })
              }}
            >
              + Agregar producto
            </button>
          </div>

          {productsList.length === 0 ? (
            <div className="muted" style={{ padding: '22px 0', textAlign: 'center' }}>
              Aún no hay productos en tu inventario. Toca <strong>+ Agregar producto</strong> para registrar el primero.
            </div>
          ) : (
            <AnimatedList
              items={productsList}
              keyExtractor={(p) => p.id}
              gap={0}
              showGradients={false}
              renderItem={(p) => {
              const refAmt = Math.max(1, Number(p.sufficientAmount) || 10)
              const curStock = Number(p.stock ?? 0)
              const pct = Math.min(100, Math.round((curStock / refAmt) * 100))
              const { bar, badge, label } = getStockBarColors(pct)
              return (
                <div
                  key={p.id}
                  className="tx-row"
                  style={{ padding: '12px 8px', borderBottom: '1px solid var(--border)' }}
                  onClick={() => {
                    vibrateSoft(8)
                    setProductModal({
                      id: p.id,
                      name: p.name,
                      desc: p.desc || '',
                      price: String(p.price ?? ''),
                      investmentCost: String(p.investmentCost ?? ''),
                      laborCost: p.laborCost ? String(p.laborCost) : '',
                      durationHours: String(p.durationHours ?? '0.5'),
                      unit: p.unit || 'uds',
                      stock: String(curStock),
                      sufficientAmount: String(refAmt),
                      restockAmount: String(p.restockAmount || 5),
                      wholesaleMinQty: p.wholesaleMinQty ? String(p.wholesaleMinQty) : '',
                      wholesalePrice: p.wholesalePrice ? String(p.wholesalePrice) : '',
                      discountEnabled: Boolean(p.discountEnabled),
                      discountPrice: p.discountPrice ? String(p.discountPrice) : '',
                      recipe: {},
                    })
                  }}
                >
                  <div className="row-between">
                    <div>
                      <strong>{p.name}</strong>
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                        Venta: <strong>{formatCOP(p.price)}</strong> · Compra: <strong>{formatCOP(p.investmentCost)}</strong>
                        {Number(p.laborCost) > 0 ? ` · Mano de obra: ${formatCOP(p.laborCost)}` : ''}
                        {p.desc ? ` · ${p.desc}` : ''}
                      </div>
                    </div>
                    <span className={`badge ${badge}`}>{label}</span>
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: bar }} />
                  </div>

                  <div className="row-between" style={{ marginTop: 8 }}>
                    <span className="muted" style={{ fontSize: 12 }}>
                      Disponibles: <strong>{curStock} {p.unit || 'uds'}</strong> (suficiente: {refAmt} {p.unit || 'uds'})
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          const add = Math.max(1, Number(p.restockAmount) || 5)
                          const unitLabel = p.unit || 'uds'
                          vibrateSoft(8)
                          setState((prev) => ({
                            ...prev,
                            products: {
                              ...prev.products,
                              [p.id]: { ...p, stock: curStock + add },
                            },
                            pendingSync: true,
                          }))
                          notify(`+${add} ${unitLabel} en ${p.name}`)
                        }}
                      >
                        +{p.restockAmount || 5} {p.unit || 'uds'}
                      </button>
                      <button
                        type="button"
                        className="btn-minus"
                        title="Eliminar producto"
                        onClick={(e) => {
                          e.stopPropagation()
                          vibrateSoft(8)
                          setItemToDelete({ type: 'product', item: p })
                        }}
                      >
                        −
                      </button>
                    </div>
                  </div>
                </div>
              )
            }}
            />
          )}
        </div>
      )
    }

    return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 12 }}>
        <div>
          <h3 className="card-title">Inventario de Insumos</h3>
          <div className="card-sub">Toca un insumo para editarlo o reponer stock</div>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          data-tour="btn-add-material"
          onClick={() => {
            vibrateSoft(10)
            setMaterialModal({
              id: null,
              name: '',
              unit: 'uds',
              desc: '',
              stock: '',
              sufficientAmount: '',
              restockAmount: '',
            })
          }}
        >
          + Agregar insumo
        </button>
      </div>

      {materialsList.length === 0 ? (
        <div className="muted" style={{ padding: '22px 0', textAlign: 'center' }}>
          Aún no hay insumos definidos. Toca <strong>+ Agregar insumo</strong> para registrar el primero.
        </div>
      ) : (
        <AnimatedList
          items={materialsList}
          keyExtractor={(m) => m.id}
          gap={0}
          showGradients={false}
          renderItem={(m) => {
          const refAmt = Math.max(1, Number(m.sufficientAmount) || Number(m.minAlert) || 10)
          const pct = Math.min(100, Math.round((Number(m.stock) / refAmt) * 100))
          const { bar, badge, label } = getStockBarColors(pct)

          return (
            <div
              style={{
                padding: '12px 4px',
                borderBottom: '1px solid var(--border)',
                cursor: 'pointer',
              }}
              onClick={() => {
                vibrateSoft(8)
                setMaterialModal({
                  id: m.id,
                  name: m.name,
                  unit: m.unit || 'uds',
                  desc: m.desc || '',
                  stock: String(m.stock ?? 0),
                  sufficientAmount: String(m.sufficientAmount ?? m.minAlert ?? 10),
                  restockAmount: String(m.restockAmount ?? 1),
                })
              }}
            >
              <div className="row-between">
                <div>
                  <strong style={{ fontSize: 13 }}>{m.name}</strong>
                  {m.desc && <div className="muted" style={{ fontSize: 11 }}>{m.desc}</div>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={`badge ${badge}`}>
                    {label} ({pct}%)
                  </span>
                  <button
                    type="button"
                    className="btn-minus"
                    title="Eliminar insumo"
                    onClick={(e) => {
                      e.stopPropagation()
                      vibrateSoft(8)
                      setItemToDelete({ type: 'material', item: m })
                    }}
                  >
                    −
                  </button>
                </div>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%`, background: bar }} />
              </div>
              <div className="row-between" style={{ marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                <span className="muted" style={{ fontSize: 12 }}>
                  Actual: <strong>{m.stock} {m.unit}</strong> / Suficiente: {refAmt} {m.unit}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleRestock(m.id)}
                  >
                    Reponer +{m.restockAmount}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      vibrateSoft(8)
                      setCustomRestockMat(m)
                      setCustomRestockQty('')
                    }}
                    title="Reponer otra cantidad"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )
        }}
        />
      )}
    </div>
    )
  }

  const recentIncomeTxs = state.transactions.filter((tx) => tx.type === 'ingreso').slice(0, 5)

  return (
    <div className="layout">
      <ScreenEdgeFlash flashEvent={flashEvent} />
      <aside className="sidebar">
        <div className="brand">
          <img
            src="/logo.png"
            alt="My Balance"
            style={{ width: 36, height: 36, borderRadius: 10, objectFit: 'cover' }}
          />
          <div>
            <div className="brand-name">My Balance</div>
            <div className="brand-sub">Finanzas y Negocios</div>
          </div>
        </div>

        <nav ref={sideNavRef} className="side-nav" data-tour="desktop-nav">
          <div ref={sidePillRef} className="sidebar-pill-indicator" aria-hidden="true" />
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`side-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => navigateTo(item.id)}
            >
              <Icon name={item.icon} size={17} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.dot && <span className="badge badge-danger">{lowMaterials.length}</span>}
            </button>
          ))}
        </nav>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
          <button
            type="button"
            className={`side-btn ${tab === 'perfil' ? 'active' : ''}`}
            style={{ marginBottom: 8, background: 'rgba(255,255,255,0.06)' }}
            onClick={() => navigateTo('perfil')}
          >
            <img
              src={currentAvatar}
              alt={displayName}
              style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }}
            />
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>Ver perfil</div>
            </div>
          </button>
          <button
            className="side-btn"
            style={{ color: '#fca5a5', padding: '8px 10px' }}
            onClick={onSignOut}
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-inner">
            <div>
              <div className="sync-title-row">
                <h1 className="page-title">
                  {tab === 'perfil' ? 'Perfil' : navItems.find((i) => i.id === tab)?.label || 'Panel'}
                </h1>
                {state.pendingSync ? (
                  <span
                    className="sync-status-icon sync-status-icon--pending"
                    title="Pendiente de sincronizar"
                    aria-label="Pendiente de sincronizar"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 4 23 10 17 10" />
                      <polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                  </span>
                ) : showSyncDoneIcon ? (
                  <span
                    className="sync-status-icon sync-status-icon--done"
                    title="Sincronizado"
                    aria-label="Sincronizado"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 4 23 10 17 10" />
                      <polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                  </span>
                ) : null}
              </div>
              <div className="page-crumb">
                Empresa · {user.user_metadata?.company_name || 'My Balance'}
              </div>
            </div>
            <div className="topbar-actions">
              <ProLockedWrap locked={false} reflectiveWhenUnlocked={isPro} inline style={{ borderRadius: 999 }}>
                <button
                  type="button"
                  className={`plan-pill-btn ${isPro || isTrial ? 'plan-pill-btn--pro' : ''}`}
                  onClick={() => {
                    vibrateSoft(8)
                    setShowPlansModal(true)
                  }}
                >
                  {isPro ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                      </svg>
                      <span>Pro</span>
                    </>
                  ) : isTrial ? (
                    <span>Prueba 15d</span>
                  ) : (
                    <span>Planes</span>
                  )}
                </button>
              </ProLockedWrap>
              <button
                type="button"
                className="btn btn-outline desktop-only"
                data-tour="desktop-quote"
                onClick={() => setShowQuoteModal(true)}
              >
                Cotizar
              </button>
              <button
                className="btn btn-primary desktop-only"
                data-tour="desktop-new-order"
                onClick={() => {
                  vibrateSoft(10)
                  if (!productId && productsList[0]?.id) setProductId(productsList[0].id)
                  setShowNewOrder(!showNewOrder)
                }}
              >
                {showNewOrder ? 'Cerrar' : 'Nuevo Pedido'}
              </button>
              <button
                type="button"
                className="help-icon-btn"
                data-tour="btn-help"
                title="Ayuda y guía rápida"
                aria-label="Ayuda y guía rápida"
                onClick={() => setShowHelpModal(true)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        <main className="container" ref={mainRef}>
          {stockAlertBanner &&
            createPortal(
              <div className="ios-glass-toast-slot ios-glass-toast-slot--alert">
                <div ref={stockBannerElRef} className="ios-glass-toast ios-glass-toast--alert" role="alert">
                  <span className="ios-glass-toast__alert-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: 13, display: 'block', color: 'var(--danger-text, #ef4444)' }}>
                      Alerta de inventario bajo
                    </strong>
                    <div style={{ fontSize: 12, marginTop: 2, opacity: 0.9, fontWeight: 500, lineHeight: 1.3 }}>
                      {stockAlertBanner}
                    </div>
                  </div>
                  {tab !== 'inventario' && (
                    <button
                      type="button"
                      className="ios-glass-toast__alert-btn"
                      onClick={() => {
                        setStockAlertBanner('')
                        navigateTo('inventario')
                      }}
                    >
                      Ver
                    </button>
                  )}
                </div>
              </div>,
              document.body
            )}

          {toast &&
            createPortal(
              <div className={`ios-glass-toast-slot ${stockAlertBanner ? 'ios-glass-toast-slot--stacked' : ''}`}>
                <div ref={toastBannerElRef} className="ios-glass-toast" role="status">
                  <span className="ios-glass-toast__dot" aria-hidden="true" />
                  <span>{toast}</span>
                </div>
              </div>,
              document.body
            )}

          {showNewOrder && (
            <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setShowNewOrder(false))}>
              <form
                ref={newOrderFormRef}
                className="receipt-card"
                data-tour="modal-new-order"
                style={{ maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleCreateOrder}
              >
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <div>
                    <h3 className="card-title" style={{ margin: 0 }}>Agendar Nuevo Pedido</h3>
                    <div className="card-sub" style={{ marginTop: 2 }}>Registra uno o varios productos en tu cola</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={(e) => suctionClose(e, () => setShowNewOrder(false))}
                  >
                    Cerrar
                  </button>
                </div>
                {productsList.length === 0 ? (
                  <div className="muted" style={{ padding: '12px 0' }}>
                    Aún no has creado productos. Ve a la sección <strong>Productos</strong> y agrega el primero.
                  </div>
                ) : (
                <>
                  <label className="label">Cliente</label>
                  <input
                    className="input"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                  {knownClients.length > 0 && (() => {
                    const q = clientName.trim().toLowerCase()
                    const matches = knownClients
                      .filter((c) => !q || c.name.toLowerCase().includes(q))
                      .slice(0, 6)
                    if (matches.length === 0) return null
                    return (
                      <div className="chip-box" style={{ marginTop: 6, padding: 6 }}>
                        {matches.map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            className={`chip-option ${clientName.trim().toLowerCase() === c.name.toLowerCase() ? 'active' : ''}`}
                            style={{ padding: '4px 9px', fontSize: 11 }}
                            onClick={() => {
                              setClientName(c.name)
                              if (c.phone) setClientPhone(c.phone)
                            }}
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    )
                  })()}

                  <label className="label">WhatsApp del cliente (opcional)</label>
                  <PhoneInput
                    countryCode={clientCountryCode}
                    onCountryChange={setClientCountryCode}
                    digits={clientPhone}
                    onDigitsChange={setClientPhone}
                    required={false}
                  />

                  <label className="label">Producto</label>
                  <div className="chip-box">
                    {productsList.map((p) => {
                      const activeProd = (productId || productsList[0]?.id) === p.id
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`chip-option ${activeProd ? 'active' : ''}`}
                          onClick={() => {
                            vibrateSoft(8)
                            setProductId(p.id)
                          }}
                        >
                          {p.name} · {formatCOP(p.price)}
                        </button>
                      )
                    })}
                  </div>

                  {(() => {
                    const selProdId = productId || productsList[0]?.id
                    const selProd = state.products[selProdId]
                    const qtyNum = Math.max(1, Math.floor(Number(orderQty) || 1))
                    const previewItems =
                      orderCart.length > 0
                        ? orderCart
                        : selProd
                        ? [{ productId: selProd.id, quantity: qtyNum }]
                        : []

                    let estTotal = 0
                    let estHours = 0
                    let invDepositVal = 0
                    let appliedBadge = null

                    for (const entry of previewItems) {
                      const p = state.products[entry.productId]
                      if (!p) continue
                      const q = Math.max(1, Math.floor(Number(entry.quantity) || 1))
                      const { unitPrice, priceMode } = getEffectiveUnitPrice(p, q)
                      estTotal += unitPrice * q
                      estHours += (Number(p.durationHours) || 5) * q
                      invDepositVal += (Number(p.investmentCost) || 0) * q
                      if (priceMode !== 'normal' && !appliedBadge) {
                        appliedBadge = { priceMode, unitPrice }
                      }
                    }

                    return (
                      <>
                        <label className="label">Cantidad</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1 }}>
                            <StepperInput
                              value={orderQty}
                              onChange={setOrderQty}
                              min={1}
                              max={9999}
                            />
                          </div>
                          {selProd && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ height: 38, marginTop: 4, whiteSpace: 'nowrap' }}
                              onClick={() => {
                                setOrderCart((prev) => {
                                  const existingIdx = prev.findIndex((x) => x.productId === selProd.id)
                                  if (existingIdx >= 0) {
                                    return prev.map((x, i) =>
                                      i === existingIdx ? { ...x, quantity: x.quantity + qtyNum } : x
                                    )
                                  }
                                  return [...prev, { productId: selProd.id, quantity: qtyNum }]
                                })
                                setOrderQty('1')
                                notify(`Agregado: ${selProd.name} ×${qtyNum}`)
                              }}
                            >
                              + Agregar otro
                            </button>
                          )}
                        </div>

                        {orderCart.length > 0 && (
                          <div className="chip-box" style={{ marginTop: 8 }}>
                            {orderCart.map((it, idx) => {
                              const p = state.products[it.productId]
                              return (
                                <button
                                  key={`${it.productId}_${idx}`}
                                  type="button"
                                  className="chip-option active"
                                  style={{ padding: '5px 10px', fontSize: 11 }}
                                  onClick={() =>
                                    setOrderCart((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  title="Quitar de este pedido"
                                >
                                  {p?.name || 'Producto'} ×{it.quantity} ×
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {previewItems.length > 0 && (
                          <div
                            style={{
                              marginTop: 8,
                              padding: '9px 11px',
                              borderRadius: 10,
                              background: 'var(--surface-sub)',
                              border: '1px solid var(--border)',
                              fontSize: 12,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 6,
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                              <span>Total: <strong>{formatCOP(estTotal)}</strong></span>
                              <span>Tiempo: <strong>{formatDurationHours(estHours)} laborales</strong></span>
                            </div>
                            {appliedBadge?.priceMode === 'wholesale' && (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="badge badge-primary">Precio al por mayor aplicado</span>
                                <span className="muted" style={{ fontSize: 11 }}>{formatCOP(appliedBadge.unitPrice)} c/u</span>
                              </div>
                            )}
                            {appliedBadge?.priceMode === 'discount' && (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="badge badge-success">Descuento aplicado</span>
                                <span className="muted" style={{ fontSize: 11 }}>{formatCOP(appliedBadge.unitPrice)} c/u</span>
                              </div>
                            )}
                          </div>
                        )}

                        <label className="label">Abono recibido</label>
                        <div className="chip-box">
                          <button
                            type="button"
                            className={`chip-option ${depositMode === 'inversion' ? 'active' : ''}`}
                            onClick={() => setDepositMode('inversion')}
                          >
                            Precio de inversión ({formatCOP(invDepositVal)})
                          </button>
                          <button
                            type="button"
                            className={`chip-option ${depositMode === 'otro' ? 'active' : ''}`}
                            onClick={() => setDepositMode('otro')}
                          >
                            Otro
                          </button>
                        </div>
                        {depositMode === 'otro' && (
                          <div style={{ marginTop: 6 }}>
                            <NumericInput
                              prefix="$"
                              value={deposit}
                              onChange={setDeposit}
                            />
                          </div>
                        )}
                      </>
                    )
                  })()}

                  <div className="row-between" style={{ marginTop: 12 }}>
                    <div>
                      <span className="label" style={{ marginTop: 0 }}>Fecha de inicio (opcional)</span>
                      <div className="muted" style={{ fontSize: 11 }}>Activa solo si deseas programarlo para otro día</div>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={useCustomStartDate}
                        onChange={(e) => setUseCustomStartDate(e.target.checked)}
                      />
                      <span className="switch-slider" />
                    </label>
                  </div>

                  {useCustomStartDate && (
                    <div style={{ marginTop: 6 }}>
                      <input
                        type="datetime-local"
                        className="input"
                        value={customStartAt}
                        onChange={(e) => setCustomStartAt(e.target.value)}
                      />
                    </div>
                  )}

                  <label className="label">Medio de pago</label>
                  <div className="chip-box">
                    {[
                      { id: 'transferencia', label: 'Transferencia' },
                      { id: 'efectivo', label: 'Efectivo' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`chip-option ${paymentMethod === m.id ? 'active' : ''}`}
                        onClick={() => {
                          vibrateSoft(8)
                          setPaymentMethod(m.id)
                        }}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="row-between" style={{ marginTop: 12 }}>
                    <span className="label" style={{ marginTop: 0 }}>Prioridad del pedido</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
                      {showNewPriorityAnim && (
                        <span className="priority-slide-pill">Pedido prioritario</span>
                      )}
                      <button
                        type="button"
                        className={`priority-icon-btn ${orderPriority ? 'active' : ''}`}
                        title="Pedido prioritario"
                        aria-label="Pedido prioritario"
                        onClick={() => {
                          const next = !orderPriority
                          setOrderPriority(next)
                          if (next) {
                            setShowNewPriorityAnim(true)
                            setTimeout(() => setShowNewPriorityAnim(false), 2200)
                          }
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill={orderPriority ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {orderPriority && (
                    <div style={{ marginTop: 6 }}>
                      <label className="label" style={{ marginTop: 0 }}>Fecha máxima de entrega</label>
                      <input
                        type="date"
                        className="input"
                        value={orderMaxDate}
                        onChange={(e) => setOrderMaxDate(e.target.value)}
                      />
                    </div>
                  )}

                  <label className="label">Notas (opcional)</label>
                  <input
                    className="input"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                  <div className="row-between" style={{ marginTop: 14, gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ flex: 1 }}
                      onClick={(e) => suctionClose(e, () => setShowNewOrder(false))}
                    >
                      Cancelar
                    </button>
                    <button className="btn btn-primary" style={{ flex: 1 }} type="submit">
                      Agendar pedido
                    </button>
                  </div>
                </>
              )}
              </form>
            </div>
          )}

          {tab === 'panel' && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Inversión Disponible</span>
                    <span className="badge badge-primary">Capital</span>
                  </div>
                  <div className="kpi-val">
                    <AnimatedCounter value={totalInversion} formatter={formatCOP} />
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Mano de Obra</span>
                    <span className="badge badge-neutral">Equipo</span>
                  </div>
                  <div className="kpi-val">
                    <AnimatedCounter value={totalManoObra} formatter={formatCOP} />
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Ganancias Netas</span>
                    <span className="badge badge-success">Utilidad</span>
                  </div>
                  <div className="kpi-val" style={{ color: 'var(--success-text)' }}>
                    <AnimatedCounter value={totalGanancia} formatter={formatCOP} />
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Por Cobrar</span>
                    <span className="badge badge-warning">Pendiente</span>
                  </div>
                  <div className="kpi-val">
                    <AnimatedCounter value={totalPorCobrar} formatter={formatCOP} />
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Pedidos en Cola</span>
                    <span className="badge badge-neutral">Activos</span>
                  </div>
                  <div className="kpi-val">{activeOrders.length} Pedidos</div>
                </div>
              </div>

              {renderOrderTimeline()}

              <Suspense fallback={null}>
                <div className="panel-desktop-split">
                  <CalendarNotes
                  notesMap={state.calendarNotes || {}}
                  isPro={isPro}
                  onRequirePro={requirePro}
                  activeOrders={activeOrders}
                  workSchedule={workSchedule}
                  onChangeCountry={(countryCode) => {
                    const nextSched = { ...workSchedule, holidayCountry: countryCode }
                    setState((prev) => ({
                      ...prev,
                      workSchedule: nextSched,
                      orders: recalculateQueue(prev.orders, prev.products, nextSched),
                      pendingSync: true,
                    }))
                    notify('Festivos del país actualizados')
                  }}
                  onAddNote={(dateKey, text) => {
                    setState((prev) => {
                      const prevList = prev.calendarNotes?.[dateKey] || []
                      return {
                        ...prev,
                        calendarNotes: {
                          ...(prev.calendarNotes || {}),
                          [dateKey]: [...prevList, { id: `note_${Date.now()}`, text }],
                        },
                        pendingSync: true,
                      }
                    })
                    notify('Anotación guardada')
                  }}
                  onDeleteNote={(dateKey, noteId) => {
                    setState((prev) => {
                      const prevList = prev.calendarNotes?.[dateKey] || []
                      return {
                        ...prev,
                        calendarNotes: {
                          ...(prev.calendarNotes || {}),
                          [dateKey]: prevList.filter((n) => n.id !== noteId),
                        },
                        pendingSync: true,
                      }
                    })
                  }}
                />

                  <ExecutiveAnalytics
                    transactions={state.transactions}
                    orders={state.orders}
                    clients={state.clients || {}}
                    hiddenClients={state.hiddenClients || {}}
                    onDeleteClient={handleDeleteClient}
                    isPro={isPro}
                    onRequirePro={requirePro}
                  />
                </div>
              </Suspense>
            </>
          )}

          {tab === 'produccion' && (
            <div className="card">
              <div className="row-between" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="card-title">Pedidos Entregados ({deliveredOrders.length})</h3>
                  <div className="card-sub">Historial de entregas y balance de la empresa</div>
                </div>
                <ProLockedWrap
                  locked={!isPro}
                  onLockedClick={() => requirePro('Exportar balance')}
                  inline
                  style={{ borderRadius: 12 }}
                >
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (!requirePro('Exportar balance')) return
                      vibrateSoft(10)
                      setShowBalanceModal(true)
                    }}
                  >
                    Exportar balance
                  </button>
                </ProLockedWrap>
              </div>
              {deliveredOrders.length === 0 ? (
                <div className="muted" style={{ padding: '22px 0', textAlign: 'center' }}>
                  Aún no hay pedidos entregados.
                </div>
              ) : (
                <AnimatedList
                  items={deliveredOrders}
                  keyExtractor={(o) => o.id}
                  gap={0}
                  showGradients={false}
                  renderItem={(o) => (
                  <div className="row-between" style={{ padding: '12px 4px', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div><strong>{o.clientName}</strong> — {o.productName}{o.quantity > 1 ? ` ×${o.quantity}` : ''}</div>
                      <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                        Entregado: {formatDateTime(o.deliveredAt || o.createdAt, isMilitary)} · {formatCOP(o.totalPrice)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="badge badge-success">Entregado</span>
                      <button
                        type="button"
                        className="btn-minus"
                        title="Eliminar pedido"
                        aria-label="Eliminar pedido"
                        onClick={() => {
                          vibrateSoft(8)
                          setOrderToDelete(o)
                        }}
                      >
                        −
                      </button>
                    </div>
                  </div>
                  )}
                />
              )}
            </div>
          )}

          {tab === 'inventario' && renderInventoryPanel()}

          {tab === 'finanzas' && (
            <>
              <div className="kpi-grid" data-tour="finanzas-kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))' }}>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Inversión Disponible</span>
                  </div>
                  <div className="kpi-val">
                    <AnimatedCounter value={totalInversion} formatter={formatCOP} />
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Transferencia: {formatCOP(balances.inversionTransferencia)} · Efectivo: {formatCOP(balances.inversionEfectivo)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Mano de Obra</span>
                  </div>
                  <div className="kpi-val">
                    <AnimatedCounter value={totalManoObra} formatter={formatCOP} />
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Transferencia: {formatCOP(balances.manoObraTransferencia)} · Efectivo: {formatCOP(balances.manoObraEfectivo)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Ganancias Netas</span>
                  </div>
                  <div className="kpi-val" style={{ color: 'var(--success-text)' }}>
                    <AnimatedCounter value={totalGanancia} formatter={formatCOP} />
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Transferencia: {formatCOP(balances.gananciaTransferencia)} · Efectivo: {formatCOP(balances.gananciaEfectivo)}
                  </div>
                </div>
              </div>

              <div className="finanzas-desktop-split">
              <form className="card" onSubmit={handleAddTransaction}>
                <h3 className="card-title">Registrar Ingreso o Egreso</h3>
                <label className="label">Tipo</label>
                <div className="chip-box">
                  {[
                    { id: 'egreso', label: 'Egreso' },
                    { id: 'ingreso', label: 'Ingreso' },
                    { id: 'abono', label: 'Abono' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`chip-option ${txType === t.id ? 'active' : ''}`}
                      onClick={() => {
                        vibrateSoft(8)
                        setTxType(t.id)
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <label className="label">Caja</label>
                <div className="chip-box">
                  {[
                    { id: 'inversion', label: 'Inversión' },
                    { id: 'mano_obra', label: 'Mano de obra' },
                    { id: 'ganancia', label: 'Ganancia' },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`chip-option ${txBucket === b.id ? 'active' : ''}`}
                      onClick={() => {
                        vibrateSoft(8)
                        setTxBucket(b.id)
                      }}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                <label className="label">Medio</label>
                <div className="chip-box">
                  {[
                    { id: 'transferencia', label: 'Transferencia' },
                    { id: 'efectivo', label: 'Efectivo' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`chip-option ${txMethod === m.id ? 'active' : ''}`}
                      onClick={() => {
                        vibrateSoft(8)
                        setTxMethod(m.id)
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <label className="label">Monto</label>
                <NumericInput
                  prefix="$"
                  value={txAmount}
                  onChange={setTxAmount}
                  required
                />
                {txType === 'abono' ? (
                  <>
                    <label className="label">Persona con pedido en curso</label>
                    <div
                      data-lenis-prevent
                      onWheel={(e) => e.stopPropagation()}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 12,
                        background: 'var(--surface-sub)',
                        padding: 8,
                        maxHeight: 170,
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      {activeOrders.filter((o) => Math.max(0, (Number(o.totalPrice) || 0) - (Number(o.paidAmount) || 0)) > 0).length === 0 ? (
                        <div className="muted" style={{ fontSize: 12, padding: '8px 6px', textAlign: 'center' }}>
                          No hay pedidos con saldo pendiente por cobrar.
                        </div>
                      ) : (
                        activeOrders
                          .filter((o) => Math.max(0, (Number(o.totalPrice) || 0) - (Number(o.paidAmount) || 0)) > 0)
                          .map((o) => {
                            const rem = Math.max(0, (Number(o.totalPrice) || 0) - (Number(o.paidAmount) || 0))
                            const selected = txAbonoOrderId === o.id
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                vibrateSoft(6)
                                setTxAbonoOrderId(o.id)
                              }}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                padding: '8px 10px',
                                borderRadius: 10,
                                border: selected
                                  ? '1.5px solid var(--primary)'
                                  : '1px solid var(--border)',
                                background: selected ? 'var(--primary-soft)' : 'var(--card)',
                                color: 'var(--text)',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 12.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {o.clientName}
                                </div>
                                <div className="muted" style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {o.productName}
                                </div>
                              </div>
                              <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)', flexShrink: 0 }}>
                                Debe {formatCOP(rem)}
                              </span>
                            </button>
                          )
                        })
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <label className="label">Concepto</label>
                    <input
                      className="input"
                      value={txDesc}
                      onChange={(e) => setTxDesc(e.target.value)}
                      required
                    />
                  </>
                )}
                <button className="btn btn-primary" style={{ marginTop: 12, width: '100%' }} type="submit">
                  Guardar movimiento
                </button>
              </form>

              <div className="card tx-history-card">
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <h3 className="card-title">Historial de Movimientos</h3>
                  <span className="muted" style={{ fontSize: 11 }}>Toca uno para ver comprobante</span>
                </div>
                <input
                  className="input"
                  style={{ marginTop: 0, marginBottom: 10 }}
                  placeholder="Buscar por referencia..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                />
                <div className="tx-history-scroll">
                {(() => {
                  const q = txSearch.trim().toLowerCase()
                  const filtered = state.transactions.filter((tx) => {
                    if (!q) return true
                    const refStr = String(tx.reference || tx.id || '').toLowerCase()
                    return refStr.startsWith(q)
                  })
                  if (filtered.length === 0) {
                    return <div className="muted" style={{ padding: '14px 0' }}>Sin movimientos encontrados.</div>
                  }
                  return (
                    <AnimatedList
                      items={filtered.slice(0, 30)}
                      keyExtractor={(tx) => tx.id}
                      gap={0}
                      showGradients={false}
                      renderItem={(tx) => (
                    <div
                      className="row-between tx-row"
                      style={{ margin: 0, padding: '10px 6px', borderRadius: 0, borderBottom: '1px solid var(--border)' }}
                      onClick={() => {
                        vibrateSoft(8)
                        setSelectedTx(tx)
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{getShortTxLabel(tx)}</div>
                      <strong style={{ color: tx.type === 'ingreso' ? 'var(--success-text)' : 'var(--danger-text)' }}>
                        {tx.type === 'ingreso' ? '+' : '-'}{formatCOP(tx.amount)}
                      </strong>
                    </div>
                      )}
                    />
                  )
                })()}
                </div>
              </div>
              </div>
            </>
          )}

          {tab === 'productos' && (
            <div className="card">
              <div className="row-between" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="card-title">Catálogo de Productos</h3>
                  <div className="card-sub">Toca un producto para editarlo</div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  data-tour="btn-add-product"
                  onClick={() => {
                    vibrateSoft(10)
                    setProductModal({
                      id: null,
                      name: '',
                      price: '',
                      investmentCost: '',
                      laborCost: '',
                      durationHours: '',
                      recipe: {},
                    })
                  }}
                >
                  + Agregar producto
                </button>
              </div>

              {productsList.length === 0 ? (
                <div className="muted" style={{ padding: '22px 0', textAlign: 'center' }}>
                  No hay productos registrados. Toca <strong>+ Agregar producto</strong> para crear el primero.
                </div>
              ) : (
                <AnimatedList
                  items={productsList}
                  keyExtractor={(p) => p.id}
                  gap={0}
                  showGradients={false}
                  renderItem={(p) => (
                  <div
                    className="tx-row"
                    style={{ margin: 0, padding: '12px 6px', borderRadius: 0, borderBottom: '1px solid var(--border)' }}
                    onClick={() => {
                      vibrateSoft(8)
                      setProductModal({
                        id: p.id,
                        name: p.name,
                        price: String(p.price ?? ''),
                        investmentCost: String(p.investmentCost ?? ''),
                        laborCost: p.laborCost ? String(p.laborCost) : '',
                        durationHours: String(p.durationHours ?? ''),
                        wholesaleMinQty: p.wholesaleMinQty ? String(p.wholesaleMinQty) : '',
                        wholesalePrice: p.wholesalePrice ? String(p.wholesalePrice) : '',
                        discountEnabled: Boolean(p.discountEnabled),
                        discountPrice: p.discountPrice ? String(p.discountPrice) : '',
                        recipe: { ...(p.recipe || {}) },
                      })
                    }}
                  >
                    <div className="row-between">
                      <strong>{p.name}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="badge badge-primary">{p.durationHours}h productivas</span>
                        <ProLockedWrap
                          locked={!isPro}
                          onLockedClick={() => requirePro('Duplicar productos')}
                          inline
                          style={{ borderRadius: 999 }}
                        >
                          <button
                            type="button"
                            className="icon-pencil-btn"
                            style={{ width: 28, height: 28 }}
                            title="Duplicar producto"
                            aria-label="Duplicar producto"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (!requirePro('Duplicar productos')) return
                              vibrateSoft(8)
                              setProductModal({
                                id: null,
                                name: `${p.name} (copia)`,
                                price: String(p.price ?? ''),
                                investmentCost: String(p.investmentCost ?? ''),
                                laborCost: p.laborCost ? String(p.laborCost) : '',
                                durationHours: String(p.durationHours ?? ''),
                                wholesaleMinQty: p.wholesaleMinQty ? String(p.wholesaleMinQty) : '',
                                wholesalePrice: p.wholesalePrice ? String(p.wholesalePrice) : '',
                                discountEnabled: Boolean(p.discountEnabled),
                                discountPrice: p.discountPrice ? String(p.discountPrice) : '',
                                recipe: { ...(p.recipe || {}) },
                              })
                            }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                          </button>
                        </ProLockedWrap>
                        <button
                          type="button"
                          className="btn-minus"
                          title="Eliminar producto"
                          onClick={(e) => {
                            e.stopPropagation()
                            vibrateSoft(8)
                            setItemToDelete({ type: 'product', item: p })
                          }}
                        >
                          −
                        </button>
                      </div>
                    </div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                      Precio: <strong>{formatCOP(p.price)}</strong> · Inversión: <strong>{formatCOP(p.investmentCost)}</strong>
                    </div>
                    {((wholesaleAddonEnabled && p.wholesaleMinQty > 0 && p.wholesalePrice > 0) ||
                      (p.discountEnabled && p.discountPrice > 0)) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                        {wholesaleAddonEnabled && p.wholesaleMinQty > 0 && p.wholesalePrice > 0 && (
                          <span className="badge badge-primary">
                            Al por mayor ({p.wholesaleMinQty}+ uds): {formatCOP(p.wholesalePrice)}
                          </span>
                        )}
                        {p.discountEnabled && p.discountPrice > 0 && (
                          <span className="badge badge-success">
                            En descuento: {formatCOP(p.discountPrice)}
                          </span>
                        )}
                      </div>
                    )}
                    {Object.keys(p.recipe || {}).length > 0 && (
                      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                        Insumos:{' '}
                        {Object.entries(p.recipe)
                          .map(([matId, qty]) => `${qty} ${state.materials[matId]?.name || matId}`)
                          .join(', ')}
                      </div>
                    )}
                  </div>
                  )}
                />
              )}
            </div>
          )}

          {tab === 'perfil' && (
            <Suspense fallback={null}>
              <ProfileView
                user={user}
                avatarSrc={state.avatar}
                isPro={isPro}
                onRequirePro={requirePro}
                onSelectAvatar={(src) =>
                  setState((prev) => ({ ...prev, avatar: src, pendingSync: true }))
                }
                notify={notify}
              />
            </Suspense>
          )}

          {tab === 'configuracion' && (
            <Suspense fallback={null}>
              <SettingsView
                user={user}
                appState={state}
                isPro={isPro}
                onRequirePro={requirePro}
                businessMode={state.businessMode || 'create'}
                onChangeBusinessMode={(mode) => {
                  setState((prev) => ({ ...prev, businessMode: mode, pendingSync: true }))
                  if (mode === 'resell' && tab === 'productos') setTab('inventario')
                  notify(mode === 'resell' ? 'Cambiado a Compro y vendo' : 'Cambiado a Creo desde 0')
                }}
                onRestoreBackup={(backupData) => {
                  setState((prev) => ({
                    ...prev,
                    businessMode: backupData.businessMode || prev.businessMode || 'create',
                    materials: backupData.materials,
                    products: backupData.products,
                    orders: recalculateQueue(
                      backupData.orders,
                      backupData.products,
                      backupData.workSchedule || prev.workSchedule
                    ),
                    transactions: backupData.transactions,
                    clients: backupData.clients,
                    hiddenClients: backupData.hiddenClients,
                    calendarNotes: backupData.calendarNotes,
                    splitConfig: backupData.splitConfig,
                    workSchedule: backupData.workSchedule || prev.workSchedule,
                    theme: backupData.theme || prev.theme,
                    addons: backupData.addons || prev.addons,
                    pendingSync: true,
                  }))
                  setTab('panel')
                  notify('Copia de seguridad restaurada correctamente')
                }}
                theme={state.theme}
                onChangeTheme={(nextTheme) =>
                  setState((prev) => ({ ...prev, theme: nextTheme, pendingSync: true }))
                }
                addons={state.addons || { wholesale: false }}
                onChangeAddons={(nextAddons) =>
                  setState((prev) => ({ ...prev, addons: nextAddons, pendingSync: true }))
                }
                onSignOut={onSignOut}
                notify={notify}
                onOpenPermissions={() => setShowPerms(true)}
                onResetAccount={handleResetAccount}
                onDeleteAccount={handleDeleteAccount}
              />
            </Suspense>
          )}
        </main>
      </div>

      <MobileFloatingNav
        items={navItems.map((it) => ({
          ...it,
          renderIcon: () => <Icon name={it.icon} size={20} />,
        }))}
        activeTab={tab}
        onSelectTab={navigateTo}
        avatarSrc={currentAvatar}
        onMenuOpenChange={setIsMobileNavOpen}
        forceCloseSignal={forceCloseNavSignal}
        forceOpenSignal={forceOpenNavSignal}
        onNewOrder={() => {
          if (!productId && productsList[0]?.id) setProductId(productsList[0].id)
          setShowNewOrder((prev) => !prev)
        }}
        onOpenQuote={() => setShowQuoteModal(true)}
      />

      {cloudChecked && !showPerms && !state.businessMode && (
        <Suspense fallback={null}>
          <BusinessModeModal
            onSelect={(mode) => {
              setState((prev) => ({ ...prev, businessMode: mode, pendingSync: true }))
              notify(mode === 'resell' ? 'Modo Compro y vendo activado' : 'Modo Creo desde 0 activado')
            }}
          />
        </Suspense>
      )}

      {showTutorial && (
        <Suspense fallback={null}>
          <SpotlightTutorial
            active={showTutorial}
            businessMode={state.businessMode || 'create'}
            onClose={() => {
              try {
                localStorage.setItem(`my_balance_tour_done_${user.id}`, '1')
              } catch {
                // ignore
              }
              setShowTutorial(false)
            }}
            tab={tab}
            navigateTo={navigateTo}
            isMobileNavOpen={isMobileNavOpen}
            openMobileNav={() => setForceOpenNavSignal((n) => n + 1)}
            closeMobileNav={() => setForceCloseNavSignal((n) => n + 1)}
            hasMaterialModal={Boolean(materialModal)}
            openMaterialModal={() =>
              setMaterialModal({
                id: null,
                name: '',
                unit: 'uds',
                desc: '',
                stock: '',
                sufficientAmount: '',
                restockAmount: '',
              })
            }
            closeMaterialModal={() => setMaterialModal(null)}
            hasProductModal={Boolean(productModal)}
            openProductModal={() =>
              setProductModal({
                id: null,
                name: '',
                price: '',
                investmentCost: '',
                laborCost: '',
                durationHours: '',
                recipe: {},
              })
            }
            closeProductModal={() => setProductModal(null)}
            showQuoteModal={showQuoteModal}
            setShowQuoteModal={setShowQuoteModal}
            showNewOrder={showNewOrder}
            openNewOrder={() => {
              if (!productId && productsList[0]?.id) setProductId(productsList[0].id)
              setShowNewOrder(true)
            }}
            closeNewOrder={() => setShowNewOrder(false)}
            setScheduleViewMode={setScheduleViewMode}
          />
        </Suspense>
      )}

      {showQuoteModal && (
        <Suspense fallback={null}>
          <QuoteModal
            companyName={user.user_metadata?.company_name || 'My Balance'}
            productsList={productsList}
            productsMap={state.products}
            activeOrders={activeOrders}
            workSchedule={workSchedule}
            getEffectiveUnitPrice={getEffectiveUnitPrice}
            isPro={isPro}
            onOpenCatalog={() => {
              if (!requirePro('El Catálogo Digital')) return
              vibrateSoft(8)
              setShowQuoteModal(false)
              setShowCatalogModal(true)
            }}
            onClose={() => setShowQuoteModal(false)}
            notify={notify}
          />
        </Suspense>
      )}

      {showCatalogModal && (
        <Suspense fallback={null}>
          <CatalogModal
            user={user}
            companyName={user.user_metadata?.company_name || 'My Balance'}
            phone={user.user_metadata?.phone_number || user.phone || ''}
            productsList={productsList}
            catalogImages={state.catalogImages || {}}
            catalogHidden={state.catalogHidden || {}}
            onUpdateCatalogMeta={(patch) =>
              setState((prev) => ({
                ...prev,
                ...patch,
                pendingSync: true,
              }))
            }
            onClose={() => setShowCatalogModal(false)}
            notify={notify}
          />
        </Suspense>
      )}

      {showPlansModal && (
        <Suspense fallback={null}>
          <PlansModal
            plan={state.plan || 'none'}
            planExpiresAt={state.planExpiresAt || null}
            onActivateTrial={() => {
              const exp = new Date(Date.now() + 15 * 86400000).toISOString()
              setState((prev) => ({
                ...prev,
                plan: 'trial',
                planExpiresAt: exp,
                pendingSync: true,
              }))
              notify('¡Prueba gratuita activada por 15 días!')
            }}
            onActivatePro={() => {
              const exp = new Date(Date.now() + 30 * 86400000).toISOString()
              setState((prev) => ({
                ...prev,
                plan: 'pro',
                planExpiresAt: exp,
                pendingSync: true,
              }))
              notify('¡Plan Pro activado por 30 días!')
            }}
            onCancelPro={() => {
              const wasTrial = state.plan === 'trial'
              setState(revertProFeatures)
              setScheduleViewMode('lista')
              setShowCatalogModal(false)
              setShowBalanceModal(false)
              notify(wasTrial ? 'Cancelaste tu prueba gratuita' : 'Cancelaste tu Plan Pro')
            }}
            onClose={() => setShowPlansModal(false)}
          />
        </Suspense>
      )}

      {showHelpModal && (
        <Suspense fallback={null}>
          <HelpGuideModal
            onClose={() => setShowHelpModal(false)}
            onStartTutorial={() => setShowTutorial(true)}
          />
        </Suspense>
      )}

      {showBalanceModal && (
        <Suspense fallback={null}>
          <BalanceExportModal
            companyName={user.user_metadata?.company_name || 'My Balance'}
            transactions={state.transactions}
            orders={state.orders}
            deliveredOrders={deliveredOrders}
            onClose={() => setShowBalanceModal(false)}
            notify={notify}
          />
        </Suspense>
      )}

      {showPerms && (
        <Suspense fallback={null}>
          <PermissionsModal
            userId={user.id}
            notify={notify}
            onClose={() => {
              try {
                localStorage.setItem(`my_balance_perms_asked_${user.id}`, '1')
              } catch {
                // ignore
              }
              setShowPerms(false)
            }}
          />
        </Suspense>
      )}

      {/* Modal Editar Horario de Trabajo (Cronograma) */}
      {scheduleModal && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setScheduleModal(null))}>
          <form
            className="receipt-card"
            style={{ maxWidth: 420, maxHeight: '86vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveSchedule}
          >
            <h3 className="card-title">Horario de trabajo</h3>
            <div className="card-sub">Configura tus días laborales, horas productivas y festivos</div>

            <label className="label">Días laborales</label>
            <div className="chip-box">
              {[
                { id: 1, label: 'Lun' },
                { id: 2, label: 'Mar' },
                { id: 3, label: 'Mié' },
                { id: 4, label: 'Jue' },
                { id: 5, label: 'Vie' },
                { id: 6, label: 'Sáb' },
                { id: 0, label: 'Dom' },
              ].map((d) => {
                const selectedDays = scheduleModal.workDays || [1, 2, 3, 4, 5, 6]
                const isOn = selectedDays.includes(d.id)
                return (
                  <button
                    key={d.id}
                    type="button"
                    className={`chip-option ${isOn ? 'active' : ''}`}
                    style={{ padding: '6px 10px' }}
                    onClick={() => {
                      const next = isOn
                        ? selectedDays.filter((x) => x !== d.id)
                        : [...selectedDays, d.id]
                      if (next.length === 0) return
                      setScheduleModal({ ...scheduleModal, workDays: next })
                    }}
                  >
                    {d.label}
                  </button>
                )
              })}
            </div>

            <label className="label">Formato de hora</label>
            <div className="chip-box">
              <button
                type="button"
                className={`chip-option ${scheduleModal.militaryTime ? 'active' : ''}`}
                onClick={() => setScheduleModal({ ...scheduleModal, militaryTime: true })}
              >
                Horario militar (24h)
              </button>
              <button
                type="button"
                className={`chip-option ${!scheduleModal.militaryTime ? 'active' : ''}`}
                onClick={() => setScheduleModal({ ...scheduleModal, militaryTime: false })}
              >
                Horario normal (12h AM/PM)
              </button>
            </div>

            <div className="grid-2">
              <div>
                <label className="label">Hora de inicio</label>
                <select
                  className="select"
                  value={scheduleModal.startHour}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, startHour: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {formatHourLabel(h, scheduleModal.militaryTime)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Hora de cierre</label>
                <select
                  className="select"
                  value={scheduleModal.endHour}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, endHour: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      {formatHourLabel(h, scheduleModal.militaryTime)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="label">Inicio descanso</label>
                <select
                  className="select"
                  value={scheduleModal.breakStartHour}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, breakStartHour: Number(e.target.value) })}
                >
                  {Array.from({ length: 25 }, (_, h) => (
                    <option key={h} value={h}>
                      {formatHourLabel(h, scheduleModal.militaryTime)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Fin descanso</label>
                <select
                  className="select"
                  value={scheduleModal.breakEndHour}
                  onChange={(e) => setScheduleModal({ ...scheduleModal, breakEndHour: Number(e.target.value) })}
                >
                  {Array.from({ length: 25 }, (_, h) => (
                    <option key={h} value={h}>
                      {formatHourLabel(h, scheduleModal.militaryTime)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              <label className="label" style={{ marginTop: 0 }}>Días festivos</label>
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <input
                  type="date"
                  className="input"
                  style={{ marginTop: 0, flex: 1 }}
                  value={holidayDateInput}
                  onChange={(e) => setHolidayDateInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (!holidayDateInput) return
                    const prevList = scheduleModal.holidays || []
                    if (!prevList.includes(holidayDateInput)) {
                      setScheduleModal({
                        ...scheduleModal,
                        holidays: [...prevList, holidayDateInput].sort(),
                      })
                    }
                    setHolidayDateInput('')
                  }}
                >
                  Agregar
                </button>
              </div>

              {(scheduleModal.holidays || []).length > 0 && (
                <div className="chip-box" style={{ marginTop: 8 }}>
                  {(scheduleModal.holidays || []).map((hDate) => (
                    <button
                      key={hDate}
                      type="button"
                      className="chip-option active"
                      style={{ padding: '4px 9px', fontSize: 11 }}
                      onClick={() =>
                        setScheduleModal({
                          ...scheduleModal,
                          holidays: (scheduleModal.holidays || []).filter((x) => x !== hDate),
                        })
                      }
                      title="Quitar festivo"
                    >
                      {hDate} ×
                    </button>
                  ))}
                </div>
              )}

              <label className="label">Horario en días festivos</label>
              <div className="chip-box">
                <button
                  type="button"
                  className={`chip-option ${!scheduleModal.holidayWorks ? 'active' : ''}`}
                  onClick={() => setScheduleModal({ ...scheduleModal, holidayWorks: false })}
                >
                  Día libre (no se trabaja)
                </button>
                <button
                  type="button"
                  className={`chip-option ${scheduleModal.holidayWorks ? 'active' : ''}`}
                  onClick={() => setScheduleModal({ ...scheduleModal, holidayWorks: true })}
                >
                  Horario reducido
                </button>
              </div>

              {scheduleModal.holidayWorks && (
                <div className="grid-2">
                  <div>
                    <label className="label">Inicio festivo</label>
                    <select
                      className="select"
                      value={scheduleModal.holidayStartHour ?? 9}
                      onChange={(e) => setScheduleModal({ ...scheduleModal, holidayStartHour: Number(e.target.value) })}
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {formatHourLabel(h, scheduleModal.militaryTime)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Cierre festivo</label>
                    <select
                      className="select"
                      value={scheduleModal.holidayEndHour ?? 13}
                      onChange={(e) => setScheduleModal({ ...scheduleModal, holidayEndHour: Number(e.target.value) })}
                    >
                      {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                        <option key={h} value={h}>
                          {formatHourLabel(h, scheduleModal.militaryTime)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="row-between" style={{ marginTop: 16 }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, () => setScheduleModal(null))}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal de Caja: Inversión Disponible o Ganancias Netas */}
      {activeBoxModal && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setActiveBoxModal(null))}>
          <div className="receipt-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center' }}>
              <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
                {activeBoxModal === 'inversion' ? 'CAJA DE INVERSIÓN DISPONIBLE' : 'CAJA DE GANANCIAS NETAS'}
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  marginTop: 4,
                  color: activeBoxModal === 'ganancia' ? 'var(--success-text)' : 'var(--text)',
                }}
              >
                {formatCOP(activeBoxModal === 'inversion' ? totalInversion : totalGanancia)}
              </div>
            </div>

            <form onSubmit={handleSaveBoxPercentage} style={{ marginTop: 14 }}>
              <label className="label">Porcentaje destinado a esta caja</label>
              <NumericInput
                suffix="%"
                useThousands={false}
                max={100}
                min={0}
                value={boxPctInput}
                onChange={setBoxPctInput}
                required
              />
              <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                Vinculado al 100%: <strong>{activeBoxModal === 'inversion' ? 'Ganancias Netas' : 'Inversión Disponible'}</strong> quedará automáticamente en{' '}
                <strong>{100 - Math.min(100, Math.max(0, Number(boxPctInput) || 0))}%</strong>.
              </div>
              <div className="row-between" style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, () => setActiveBoxModal(null))}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Guardar
                </button>
              </div>
            </form>

            <div className="receipt-divider" />

            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
              Últimos 5 movimientos sumados ({activeBoxModal === 'inversion' ? splitConfig.inversionPct : splitConfig.gananciaPct}%)
            </div>
            {recentIncomeTxs.length === 0 ? (
              <div className="muted" style={{ fontSize: 12 }}>Aún no hay ingresos registrados.</div>
            ) : (
              recentIncomeTxs.map((tx) => {
                const pct = activeBoxModal === 'inversion' ? splitConfig.inversionPct : splitConfig.gananciaPct
                const share = Math.round((tx.amount * pct) / 100)
                return (
                  <div key={tx.id} className="row-between" style={{ padding: '6px 0', fontSize: 12, borderBottom: '1px solid var(--border)' }}>
                    <span>{getShortTxLabel(tx)}</span>
                    <strong style={{ color: 'var(--success-text)' }}>+{formatCOP(share)}</strong>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Modal Agregar / Editar Insumo (Inventario) */}
      {materialModal && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setMaterialModal(null))}>
          <form
            className="receipt-card"
            data-tour="modal-material"
            style={{ maxWidth: 420, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveMaterial}
          >
            <h3 className="card-title">{materialModal.id ? 'Editar insumo' : 'Agregar insumo'}</h3>

            <label className="label">Nombre del insumo</label>
            <input
              className="input"
              value={materialModal.name}
              onChange={(e) => setMaterialModal({ ...materialModal, name: e.target.value })}
              required
            />

            <label className="label">Unidad de medida</label>
            <div className="chip-box">
              {UNIT_OPTIONS.map((u) => (
                <button
                  key={u.value}
                  type="button"
                  className={`chip-option ${materialModal.unit === u.value ? 'active' : ''}`}
                  onClick={() => {
                    vibrateSoft(8)
                    setMaterialModal({ ...materialModal, unit: u.value })
                  }}
                >
                  {u.label}
                </button>
              ))}
            </div>

            <label className="label">Descripción (uso o rendimiento)</label>
            <input
              className="input"
              value={materialModal.desc}
              onChange={(e) => setMaterialModal({ ...materialModal, desc: e.target.value })}
            />

            <div className="grid-2">
              <div>
                <label className="label">Cantidad actual</label>
                <NumericInput
                  value={materialModal.stock}
                  onChange={(v) => setMaterialModal({ ...materialModal, stock: v })}
                  required
                />
              </div>
              <div>
                <label className="label">Cantidad suficiente</label>
                <NumericInput
                  value={materialModal.sufficientAmount}
                  onChange={(v) => setMaterialModal({ ...materialModal, sufficientAmount: v })}
                  required
                />
              </div>
            </div>

            <label className="label">Reponer (cantidad estándar por paquete)</label>
            <NumericInput
              value={materialModal.restockAmount}
              onChange={(v) => setMaterialModal({ ...materialModal, restockAmount: v })}
              required
            />

            <div className="row-between" style={{ marginTop: 14 }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, () => setMaterialModal(null))}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Reponer cantidad espontánea (+) */}
      {customRestockMat && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setCustomRestockMat(null))}>
          <form
            className="receipt-card"
            style={{ maxWidth: 340 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              handleRestock(customRestockMat.id, customRestockQty)
              setCustomRestockMat(null)
            }}
          >
            <h3 className="card-title">Reponer {customRestockMat.name}</h3>
            <label className="label">Cantidad a agregar ({customRestockMat.unit})</label>
            <NumericInput
              value={customRestockQty}
              onChange={setCustomRestockQty}
              required
            />
            <div className="row-between" style={{ marginTop: 14 }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, () => setCustomRestockMat(null))}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Agregar / Editar Producto */}
      {productModal && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setProductModal(null))}>
          <form
            className="receipt-card"
            data-tour="modal-product"
            style={{ maxWidth: 430, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProduct}
          >
            <h3 className="card-title">{productModal.id ? 'Editar producto' : 'Agregar producto'}</h3>

            {!isResellMode && materialsList.length === 0 ? (
              <div style={{ padding: '14px 0' }}>
                <div
                  className="muted"
                  style={{
                    background: 'var(--surface-sub)',
                    padding: '14px',
                    borderRadius: 12,
                    fontSize: 13,
                    lineHeight: 1.5,
                  }}
                >
                  Aún no hay insumos definidos en tu inventario. Ve primero a la sección <strong>Inventario</strong> y agrega al menos un insumo antes de crear un producto.
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  onClick={() => {
                    setProductModal(null)
                    navigateTo('inventario')
                  }}
                >
                  Ir a Inventario
                </button>
              </div>
            ) : (
              <>
            <label className="label">Nombre del producto</label>
            <input
              className="input"
              value={productModal.name}
              onChange={(e) => setProductModal({ ...productModal, name: e.target.value })}
              required
            />

            <div className="grid-2">
              <div>
                <label className="label">Precio</label>
                <NumericInput
                  prefix="$"
                  value={productModal.price}
                  onChange={(v) => setProductModal({ ...productModal, price: v })}
                  required
                />
              </div>
              <div>
                <label className="label">{isResellMode ? 'Costo de compra' : 'Valor de inversión'}</label>
                <NumericInput
                  prefix="$"
                  value={productModal.investmentCost}
                  onChange={(v) => setProductModal({ ...productModal, investmentCost: v })}
                  required
                />
              </div>
            </div>

            <label className="label">Mano de obra (c/u, opcional)</label>
            <NumericInput
              prefix="$"
              value={productModal.laborCost ?? ''}
              onChange={(v) => setProductModal({ ...productModal, laborCost: v })}
              placeholder="0 si trabajas solo"
            />

            {isResellMode && (
              <>
                <div className="grid-2">
                  <div>
                    <label className="label">Unidades existentes</label>
                    <NumericInput
                      value={productModal.stock ?? ''}
                      onChange={(v) => setProductModal({ ...productModal, stock: v })}
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Cantidad suficiente</label>
                    <NumericInput
                      value={productModal.sufficientAmount ?? ''}
                      onChange={(v) => setProductModal({ ...productModal, sufficientAmount: v })}
                      required
                    />
                  </div>
                </div>
                <label className="label">Unidad de medida (para descontar al vender)</label>
                <select
                  className="input"
                  value={productModal.unit || 'uds'}
                  onChange={(e) => setProductModal({ ...productModal, unit: e.target.value })}
                >
                  <option value="uds">Unidades (uds)</option>
                  <option value="m">Metros (m)</option>
                  <option value="cm">Centímetros (cm)</option>
                  <option value="rollo">Rollos</option>
                  <option value="paquete">Paquetes</option>
                  <option value="caja">Cajas</option>
                  <option value="par">Pares</option>
                  <option value="kg">Kilogramos (kg)</option>
                  <option value="g">Gramos (g)</option>
                  <option value="L">Litros (L)</option>
                  <option value="ml">Mililitros (ml)</option>
                </select>
                <label className="label">Reponer (paquete estándar en {productModal.unit || 'uds'})</label>
                <NumericInput
                  value={productModal.restockAmount ?? ''}
                  onChange={(v) => setProductModal({ ...productModal, restockAmount: v })}
                />
              </>
            )}

            {!isResellMode && (
              <>
                <label className="label">Horas productivas (horas y minutos)</label>
                <DurationPicker
                  value={productModal.durationHours}
                  onChange={(v) => setProductModal({ ...productModal, durationHours: v })}
                />
              </>
            )}

            <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: 'var(--surface-sub)', border: '1px solid var(--border)' }}>
              <div className="row-between">
                <div>
                  <strong style={{ fontSize: 12 }}>Producto en descuento</strong>
                  <div className="muted" style={{ fontSize: 11 }}>Aplica precio promocional automáticamente</div>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={Boolean(productModal.discountEnabled)}
                    onChange={(e) =>
                      setProductModal({ ...productModal, discountEnabled: e.target.checked })
                    }
                  />
                  <span className="switch-slider" />
                </label>
              </div>

              {productModal.discountEnabled && (
                <div style={{ marginTop: 8 }}>
                  <label className="label" style={{ marginTop: 0 }}>Precio con descuento (c/u)</label>
                  <NumericInput
                    prefix="$"
                    value={productModal.discountPrice || ''}
                    onChange={(v) => setProductModal({ ...productModal, discountPrice: v })}
                  />
                </div>
              )}
            </div>

            {wholesaleAddonEnabled && (
              <div style={{ marginTop: 10, padding: 12, borderRadius: 12, background: 'var(--surface-sub)', border: '1px solid var(--border)' }}>
                <strong style={{ fontSize: 12 }}>Al por mayor</strong>
                <div className="grid-2" style={{ marginTop: 6 }}>
                  <div>
                    <label className="label" style={{ marginTop: 0 }}>Cantidad mínima</label>
                    <StepperInput
                      value={productModal.wholesaleMinQty || '0'}
                      onChange={(v) => setProductModal({ ...productModal, wholesaleMinQty: v })}
                      min={0}
                      max={9999}
                    />
                  </div>
                  <div>
                    <label className="label" style={{ marginTop: 0 }}>Precio al por mayor</label>
                    <NumericInput
                      prefix="$"
                      value={productModal.wholesalePrice || ''}
                      onChange={(v) => setProductModal({ ...productModal, wholesalePrice: v })}
                    />
                  </div>
                </div>
              </div>
            )}

            {!isResellMode && (
              <>
                <label className="label">Insumos requeridos</label>
                {materialsList.length === 0 ? (
              <div
                className="muted"
                style={{
                  background: 'var(--surface-sub)',
                  padding: '10px 12px',
                  borderRadius: 10,
                  marginTop: 4,
                  fontSize: 12,
                }}
              >
                Aún no hay insumos definidos en el inventario.
              </div>
            ) : (
              <div style={{ marginTop: 4 }}>
                <div className="chip-box">
                  {materialsList.map((m) => {
                    const isAdded = productModal.recipe?.[m.id] !== undefined
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`chip-option ${isAdded ? 'active' : ''}`}
                        onClick={() => {
                          vibrateSoft(8)
                          const nextRec = { ...(productModal.recipe || {}) }
                          if (isAdded) {
                            delete nextRec[m.id]
                          } else {
                            nextRec[m.id] = 1
                          }
                          setProductModal({ ...productModal, recipe: nextRec })
                        }}
                      >
                        {m.name} ({m.unit})
                      </button>
                    )
                  })}
                </div>

                {Object.entries(productModal.recipe || {}).map(([matId, qty]) => {
                  const mat = state.materials[matId]
                  if (!mat) return null
                  return (
                    <div key={matId} className="row-between" style={{ marginTop: 8, gap: 8 }}>
                      <span style={{ fontSize: 13 }}>{mat.name} ({mat.unit})</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: 176 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <StepperInput
                            min={1}
                            max={99999}
                            value={String(qty)}
                            onChange={(v) =>
                              setProductModal({
                                ...productModal,
                                recipe: { ...productModal.recipe, [matId]: v },
                              })
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className="btn-minus"
                          onClick={() => {
                            const nextRec = { ...productModal.recipe }
                            delete nextRec[matId]
                            setProductModal({ ...productModal, recipe: nextRec })
                          }}
                        >
                          −
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
              </>
            )}

            <div className="row-between" style={{ marginTop: 16 }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, () => setProductModal(null))}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Guardar
              </button>
            </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* Comprobante Bancario Ejecutivo */}
      {selectedTx && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setSelectedTx(null))}>
          <div
            className="receipt-card"
            style={{ padding: 0, overflow: 'hidden', maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera ejecutiva coherente con el tema activo */}
            <div
              style={{
                background:
                  'radial-gradient(circle at 50% 35%, rgba(var(--primary-rgb, 26, 177, 120), 0.42) 0%, transparent 68%), linear-gradient(135deg, color-mix(in srgb, var(--primary) 16%, #070b14) 0%, color-mix(in srgb, var(--primary) 36%, #0b101c) 52%, color-mix(in srgb, var(--primary) 24%, #090e18) 100%)',
                color: '#ffffff',
                padding: '18px 20px 30px',
                textAlign: 'center',
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '1.2px',
                  color: 'color-mix(in srgb, var(--primary) 44%, #ffffff)',
                }}
              >
                MY BALANCE · COMPROBANTE OFICIAL
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                {user.user_metadata?.company_name || 'My Balance'}
              </div>
              <div
                style={{
                  display: 'inline-block',
                  marginTop: 8,
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 10.5,
                  fontWeight: 600,
                  background: 'rgba(255, 255, 255, 0.14)',
                  color: '#e0e7ff',
                }}
              >
                Ref: {selectedTx.reference || selectedTx.id}
              </div>
            </div>

            <div style={{ padding: '18px 20px 20px' }}>
              <div style={{ textAlign: 'center', marginBottom: 14 }}>
                <div
                  className={`receipt-badge ${selectedTx.type === 'ingreso' ? 'in' : 'out'}`}
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    margin: '-42px auto 10px',
                    width: 48,
                    height: 48,
                    fontSize: 20,
                    boxShadow: 'none',
                    border: '3px solid var(--card)',
                  }}
                >
                  {selectedTx.type === 'ingreso' ? '✓' : '↑'}
                </div>
                <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.6px' }}>
                  {selectedTx.type === 'ingreso' ? '+' : '-'}{formatCOP(selectedTx.amount)}
                </div>
                <span
                  className={`badge ${selectedTx.type === 'ingreso' ? 'badge-success' : 'badge-danger'}`}
                  style={{ marginTop: 6 }}
                >
                  {selectedTx.type === 'ingreso' ? 'Ingreso aprobado' : 'Egreso registrado'}
                </span>
              </div>

              <div
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  padding: '6px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {[
                  {
                    label: selectedTx.type === 'ingreso' ? 'Enviado por' : 'Pagado a',
                    value: selectedTx.clientName || selectedTx.title || selectedTx.desc,
                    color: '#6366f1',
                    bg: 'rgba(99, 102, 241, 0.12)',
                    icon: (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="8" r="4" />
                        <path d="M5 20a7 7 0 0 1 14 0" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Producto',
                    value: selectedTx.productName || 'Movimiento general',
                    color: '#1ab178',
                    bg: 'rgba(26, 177, 120, 0.12)',
                    icon: (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                        <circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Fecha y hora',
                    value: formatDateTime(selectedTx.date, isMilitary),
                    color: '#0ea5e9',
                    bg: 'rgba(14, 165, 233, 0.12)',
                    icon: (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="3" />
                        <path d="M16 2v4M8 2v4M3 10h18" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Medio de pago',
                    value: selectedTx.method === 'cuenta' ? 'Transferencia' : selectedTx.method,
                    color: '#8b5cf6',
                    bg: 'rgba(139, 92, 246, 0.12)',
                    icon: (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 8h16l-4-4M20 16H4l4 4" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Concepto',
                    value: getShortTxLabel(selectedTx),
                    color: '#f59e0b',
                    bg: 'rgba(245, 158, 11, 0.14)',
                    icon: (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="5" y="3" width="14" height="18" rx="2" />
                        <path d="M9 8h6M9 12h6M9 16h4" />
                      </svg>
                    ),
                  },
                ].map((r, i) => (
                  <div
                    key={r.label}
                    className="receipt-row"
                    style={{
                      padding: '8px 0',
                      borderTop: i > 0 ? '1px solid var(--border)' : 'none',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          background: r.bg,
                          color: r.color,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {r.icon}
                      </span>
                      <span>{r.label}</span>
                    </span>
                    <strong style={{ textAlign: 'right', textTransform: r.label === 'Medio de pago' ? 'capitalize' : undefined }}>
                      {r.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="row-between" style={{ gap: 8, marginTop: 16 }}>
                <button
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                  onClick={async () => {
                    vibrateSoft(10)
                    const companyTitle = user.user_metadata?.company_name || 'My Balance'
                    const blob = await generateReceiptBlob(selectedTx, companyTitle)
                    if (!blob) return
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `comprobante-${selectedTx.reference || selectedTx.id}.png`
                    a.click()
                    URL.revokeObjectURL(url)
                    notify('Imagen descargada')
                  }}
                >
                  Descargar
                </button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={async () => {
                    vibrateSoft(10)
                    const companyTitle = user.user_metadata?.company_name || 'My Balance'
                    const blob = await generateReceiptBlob(selectedTx, companyTitle)
                    if (!blob) return
                    const file = new File([blob], `comprobante-mybalance.png`, { type: 'image/png' })
                    if (navigator.canShare && navigator.canShare({ files: [file] })) {
                      try {
                        await navigator.share({
                          files: [file],
                          title: `Comprobante ${user.user_metadata?.company_name || 'My Balance'}`,
                        })
                      } catch {
                        // cancelado
                      }
                    } else {
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `comprobante-${selectedTx.reference || selectedTx.id}.png`
                      a.click()
                      URL.revokeObjectURL(url)
                      notify('Imagen descargada para compartir')
                    }
                  }}
                >
                  Compartir
                </button>
                <button className="btn btn-outline" style={{ flex: 1 }} onClick={(e) => suctionClose(e, () => setSelectedTx(null))}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {orderToDelete && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setOrderToDelete(null))}>
          <div className="receipt-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: 6 }}>Eliminar pedido</h3>
            <p className="muted" style={{ margin: '0 0 10px', lineHeight: 1.45 }}>
              ¿Estás seguro de eliminar el pedido de <strong>{orderToDelete.clientName}</strong> ({orderToDelete.productName})?
            </p>
            <div
              style={{
                background: 'var(--danger-soft)',
                color: 'var(--danger-text)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              Esta acción eliminará el pedido del cronograma o historial de entregas, borrará el dinero y los movimientos registrados por este pedido, y devolverá al inventario los insumos que se descontaron al crearlo. Esta acción no se puede deshacer.
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={(e) => suctionClose(e, () => setOrderToDelete(null))}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, background: 'var(--danger)' }}
                onClick={handleConfirmDeleteOrder}
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {itemToDelete && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setItemToDelete(null))}>
          <div className="receipt-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: 6 }}>
              {itemToDelete.type === 'material' ? 'Eliminar insumo' : 'Eliminar producto'}
            </h3>
            <p className="muted" style={{ margin: '0 0 10px', lineHeight: 1.45 }}>
              ¿Estás seguro de eliminar {itemToDelete.type === 'material' ? 'el insumo' : 'el producto'}{' '}
              <strong>{itemToDelete.item.name}</strong>?
            </p>
            <div
              style={{
                background: 'var(--danger-soft)',
                color: 'var(--danger-text)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              {itemToDelete.type === 'material'
                ? 'Esta acción eliminará el insumo de tu inventario de forma permanente. Si algún producto lo utiliza en su receta, dejará de descontarse automáticamente en futuros pedidos. Esta acción no se puede deshacer.'
                : 'Esta acción eliminará el producto de tu catálogo y ya no podrás agendar nuevos pedidos con él. Los pedidos ya creados y tu historial financiero se mantendrán intactos. Esta acción no se puede deshacer.'}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={(e) => suctionClose(e, () => setItemToDelete(null))}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, background: 'var(--danger)' }}
                onClick={() => {
                  if (itemToDelete.type === 'material') {
                    handleDeleteMaterial(itemToDelete.item.id)
                  } else {
                    handleDeleteProduct(itemToDelete.item.id)
                  }
                  setItemToDelete(null)
                }}
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
      {deliverWarnOrder && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setDeliverWarnOrder(null))}>
          <div className="receipt-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: 6 }}>Saldo pendiente por cobrar</h3>
            <p className="muted" style={{ margin: '0 0 10px', lineHeight: 1.45 }}>
              El pedido de <strong>{deliverWarnOrder.clientName}</strong> aún tiene un saldo pendiente de{' '}
              <strong>{formatCOP(Math.max(0, deliverWarnOrder.totalPrice - deliverWarnOrder.paidAmount))}</strong>.
            </p>
            <div
              style={{
                background: 'var(--warning-soft)',
                color: 'var(--warning-text)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              Si lo marcas como entregado sin cobrar el restante, ese dinero no se sumará a tus finanzas. ¿Cómo deseas continuar?
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const o = deliverWarnOrder
                  setDeliverWarnOrder(null)
                  handleCompletePayment(o, 'transferencia')
                  handleMarkDelivered(o.id, true)
                }}
              >
                Cobrar restante y entregar
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={{ color: 'var(--danger-text)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                onClick={() => {
                  const id = deliverWarnOrder.id
                  setDeliverWarnOrder(null)
                  handleMarkDelivered(id, true)
                }}
              >
                Entregar sin cobrar
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={(e) => suctionClose(e, () => setDeliverWarnOrder(null))}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {priorityModalOrder && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setPriorityModalOrder(null))}>
          <div className="receipt-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ marginBottom: 4 }}>Pedido prioritario</h3>
            <div className="card-sub" style={{ marginBottom: 12 }}>
              Define la fecha máxima de entrega para <strong>{priorityModalOrder.clientName}</strong>
            </div>
            <label className="label" style={{ marginTop: 0 }}>Fecha máxima de entrega (opcional)</label>
            <input
              type="date"
              className="input"
              value={priorityModalDate}
              onChange={(e) => setPriorityModalDate(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={(e) => suctionClose(e, () => setPriorityModalOrder(null))}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  handleToggleOrderPriority(priorityModalOrder, true, priorityModalDate)
                  setPriorityModalOrder(null)
                }}
              >
                Activar prioridad
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
