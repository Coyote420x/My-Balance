import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useMemo, useRef, useState } from 'react'

gsap.registerPlugin(useGSAP)
import AuthScreen from './components/AuthScreen'
import PermissionsModal from './components/PermissionsModal'
import PhoneInput, { validatePhone } from './components/PhoneInput'
import ProfileView from './components/ProfileView'
import SettingsView from './components/SettingsView'
import { PRESET_AVATARS } from './lib/avatars'
import { getOfflineSession, setOfflineSession, syncPendingOfflineAccounts } from './lib/offlineAuth'
import { generateReceiptBlob } from './lib/receiptImage'
import { formatDateTime, recalculateQueue } from './lib/scheduler'
import {
  fetchCloudState,
  formatCOP,
  loadLocalState,
  saveLocalState,
  syncStateToCloud,
} from './lib/storage'
import { supabase } from './lib/supabase'
import { applyThemeToDocument } from './lib/theme'
import { checkCredentialsAvailability, logUserRegistration, normalizeUsername } from './lib/userLog'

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
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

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
          // Error de red / sin internet real: mantener sesión local offline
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

  const handleSignOut = async () => {
    setOfflineSession(null)
    setSession(null)
    try {
      await supabase.auth.signOut()
    } catch {
      // Ignorar si no hay internet al cerrar sesión
    }
  }

  if (authLoading) {
    return (
      <div className="auth-wrap">
        <div className="auth-card" style={{ textAlign: 'center', padding: 36 }}>
          <img src="/logo.png" alt="My Balance" className="auth-logo" />
          <div className="muted">Cargando My Balance...</div>
        </div>
      </div>
    )
  }

  if (!session?.user) {
    return <AuthScreen onOfflineAuth={(u) => setSession({ user: u })} />
  }

  if (!session.user.user_metadata?.phone_number && !session.user.phone) {
    return <CompleteProfileStep user={session.user} onSaved={(u) => setSession({ ...session, user: u })} />
  }

  return <Dashboard user={session.user} onSignOut={handleSignOut} />
}

function CompleteProfileStep({ user, onSaved }) {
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
        </form>
      </div>
    </div>
  )
}

function Dashboard({ user, onSignOut }) {
  const [state, setState] = useState(() => loadLocalState(user.id))
  const [tab, setTab] = useState('panel')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [showPerms, setShowPerms] = useState(() => {
    try {
      return !localStorage.getItem(`my_balance_perms_asked_${user.id}`)
    } catch {
      return false
    }
  })
  const [search, setSearch] = useState('')
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [rescheduleId, setRescheduleId] = useState(null)
  const [rescheduleValue, setRescheduleValue] = useState('')
  const [selectedTx, setSelectedTx] = useState(null)
  const [toast, setToast] = useState('')
  const [pullProgress, setPullProgress] = useState(0)
  const tabHistoryRef = useRef([])
  const lastBackPressRef = useRef(0)
  const mainRef = useRef(null)
  const touchStartYRef = useRef(null)

  const navigateTo = (nextTab) => {
    if (nextTab === tab) return
    tabHistoryRef.current.push(tab)
    window.history.pushState({ myBalanceTab: nextTab }, '')
    setTab(nextTab)
  }

  useEffect(() => {
    window.history.replaceState({ myBalanceTab: 'panel' }, '')
    window.history.pushState({ myBalanceGuard: true }, '')

    const onPopState = () => {
      if (selectedTx) {
        setSelectedTx(null)
        window.history.pushState({ myBalanceGuard: true }, '')
        return
      }
      if (drawerOpen) {
        setDrawerOpen(false)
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
  }, [tab, selectedTx, drawerOpen, showNewOrder])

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
  const [productId, setProductId] = useState('strap')
  const [deposit, setDeposit] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cuenta')
  const [notes, setNotes] = useState('')

  // Form movimiento financiero manual
  const [txType, setTxType] = useState('egreso')
  const [txBucket, setTxBucket] = useState('inversion')
  const [txMethod, setTxMethod] = useState('cuenta')
  const [txAmount, setTxAmount] = useState('')
  const [txDesc, setTxDesc] = useState('')

  const notify = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  // Cargar desde Supabase al iniciar si no hay cambios pendientes
  useEffect(() => {
    fetchCloudState(user.id).then((cloud) => {
      if (cloud && !loadLocalState(user.id).pendingSync) {
        setState(cloud)
      }
    })
  }, [user.id])

  // Guardar local + sincronizar en la nube
  useEffect(() => {
    saveLocalState(state, user.id)
    if (state.pendingSync && navigator.onLine) {
      syncStateToCloud(state, user.id).then((ok) => {
        if (ok) setState((prev) => ({ ...prev, pendingSync: false }))
      })
    }
  }, [state, user.id])

  useEffect(() => {
    const onOnline = () => {
      setState((prev) => {
        if (!prev.pendingSync) return prev
        syncStateToCloud(prev, user.id).then((ok) => {
          if (ok) setState((p) => ({ ...p, pendingSync: false }))
        })
        return prev
      })
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [user.id])

  const lowMaterials = useMemo(
    () => Object.values(state.materials).filter((m) => m.stock <= m.minAlert),
    [state.materials]
  )

  const balances = useMemo(() => {
    const res = {
      inversionCuenta: 0,
      inversionEfectivo: 0,
      gananciaCuenta: 0,
      gananciaEfectivo: 0,
    }
    for (const tx of state.transactions) {
      const sign = tx.type === 'ingreso' ? 1 : -1
      if (tx.bucket === 'inversion') {
        if (tx.method === 'cuenta') res.inversionCuenta += sign * tx.amount
        else res.inversionEfectivo += sign * tx.amount
      } else {
        if (tx.method === 'cuenta') res.gananciaCuenta += sign * tx.amount
        else res.gananciaEfectivo += sign * tx.amount
      }
    }
    return res
  }, [state.transactions])

  const totalInversion = balances.inversionCuenta + balances.inversionEfectivo
  const totalGanancia = balances.gananciaCuenta + balances.gananciaEfectivo

  const activeOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return state.orders
      .filter((o) => o.status !== 'entregado')
      .filter((o) => !q || o.clientName.toLowerCase().includes(q) || o.productName.toLowerCase().includes(q))
  }, [state.orders, search])

  const deliveredOrders = state.orders.filter((o) => o.status === 'entregado')
  const totalPorCobrar = state.orders
    .filter((o) => o.status !== 'entregado')
    .reduce((sum, o) => sum + Math.max(0, o.totalPrice - o.paidAmount), 0)

  const handleCreateOrder = (e) => {
    e.preventDefault()
    const product = state.products[productId]
    if (!clientName.trim() || !product) return

    const total = Number(product.price)
    const paid = Math.min(total, Math.max(0, Number(deposit) || 0))
    const invTarget = Number(product.investmentCost)

    const newTxs = []
    if (paid > 0) {
      const toInv = Math.min(paid, invTarget)
      const toGain = paid - toInv
      const nowIso = new Date().toISOString()
      if (toInv > 0) {
        newTxs.push({
          id: `tx_${Date.now()}_inv`,
          date: nowIso,
          type: 'ingreso',
          bucket: 'inversion',
          method: paymentMethod,
          amount: toInv,
          clientName: clientName.trim(),
          productName: product.name,
          desc: `Abono inversión: ${product.name} (${clientName.trim()})`,
        })
      }
      if (toGain > 0) {
        newTxs.push({
          id: `tx_${Date.now()}_gan`,
          date: nowIso,
          type: 'ingreso',
          bucket: 'ganancia',
          method: paymentMethod,
          amount: toGain,
          clientName: clientName.trim(),
          productName: product.name,
          desc: `Abono ganancia: ${product.name} (${clientName.trim()})`,
        })
      }
    }

    const updatedMaterials = { ...state.materials }
    for (const [matId, qty] of Object.entries(product.recipe || {})) {
      if (updatedMaterials[matId]) {
        updatedMaterials[matId] = {
          ...updatedMaterials[matId],
          stock: Math.max(0, updatedMaterials[matId].stock - qty),
        }
      }
    }

    const maxQueue = state.orders.reduce((m, o) => Math.max(m, o.queueIndex || 0), 0)
    const newOrder = {
      id: `ord_${Date.now()}`,
      clientName: clientName.trim(),
      productId,
      productName: product.name,
      totalPrice: total,
      investmentCost: invTarget,
      paidAmount: paid,
      status: 'pendiente',
      queueIndex: maxQueue + 1,
      manualStartAt: null,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    }

    setState((prev) => ({
      ...prev,
      orders: recalculateQueue([...prev.orders, newOrder], prev.products),
      materials: updatedMaterials,
      transactions: [...newTxs, ...prev.transactions],
      pendingSync: true,
    }))

    setClientName('')
    setDeposit('')
    setNotes('')
    setShowNewOrder(false)
    notify('Pedido agendado en cola y materiales descontados')
  }

  const handleSaveReschedule = (orderId) => {
    if (!rescheduleValue) return
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, manualStartAt: new Date(rescheduleValue).toISOString() } : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products),
      pendingSync: true,
    }))
    setRescheduleId(null)
    notify('Cronograma recalculado en cascada')
  }

  const handleCompletePayment = (order, method = 'cuenta') => {
    const remaining = order.totalPrice - order.paidAmount
    if (remaining <= 0) return

    const invAlreadyCovered = Math.min(order.paidAmount, order.investmentCost)
    const invRemaining = Math.max(0, order.investmentCost - invAlreadyCovered)
    const toInv = Math.min(remaining, invRemaining)
    const toGain = remaining - toInv
    const nowIso = new Date().toISOString()

    const newTxs = []
    if (toInv > 0) {
      newTxs.push({
        id: `tx_${Date.now()}_inv2`,
        date: nowIso,
        type: 'ingreso',
        bucket: 'inversion',
        method,
        amount: toInv,
        clientName: order.clientName,
        productName: order.productName,
        desc: `Saldo inversión: ${order.productName} (${order.clientName})`,
      })
    }
    if (toGain > 0) {
      newTxs.push({
        id: `tx_${Date.now()}_gan2`,
        date: nowIso,
        type: 'ingreso',
        bucket: 'ganancia',
        method,
        amount: toGain,
        clientName: order.clientName,
        productName: order.productName,
        desc: `Saldo ganancia: ${order.productName} (${order.clientName})`,
      })
    }

    const updatedOrders = state.orders.map((o) =>
      o.id === order.id ? { ...o, paidAmount: o.totalPrice } : o
    )

    setState((prev) => ({
      ...prev,
      orders: updatedOrders,
      transactions: [...newTxs, ...prev.transactions],
      pendingSync: true,
    }))
    notify('Pago completado y asignado a Inversión/Ganancia')
  }

  const handleMarkDelivered = (orderId) => {
    const updated = state.orders.map((o) =>
      o.id === orderId ? { ...o, status: 'entregado' } : o
    )
    setState((prev) => ({
      ...prev,
      orders: recalculateQueue(updated, prev.products),
      pendingSync: true,
    }))
    notify('Pedido marcado como entregado')
  }

  const handleRestock = (matId) => {
    const mat = state.materials[matId]
    if (!mat) return
    setState((prev) => ({
      ...prev,
      materials: {
        ...prev.materials,
        [matId]: { ...mat, stock: mat.stock + mat.restockAmount },
      },
      pendingSync: true,
    }))
    notify(`+${mat.restockAmount} ${mat.unit} agregados a ${mat.name}`)
  }

  const handleAddTransaction = (e) => {
    e.preventDefault()
    const amount = Number(txAmount)
    if (!amount || !txDesc.trim()) return
    const newTx = {
      id: `tx_${Date.now()}`,
      date: new Date().toISOString(),
      type: txType,
      bucket: txBucket,
      method: txMethod,
      amount,
      desc: txDesc.trim(),
    }
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      pendingSync: true,
    }))
    setTxAmount('')
    setTxDesc('')
    notify('Movimiento financiero guardado')
  }

  const navItems = [
    { id: 'panel', label: 'Panel', icon: 'panel' },
    { id: 'produccion', label: 'Producción', icon: 'prod' },
    { id: 'finanzas', label: 'Finanzas', icon: 'fin' },
    { id: 'inventario', label: 'Inventario', icon: 'inv', dot: lowMaterials.length > 0 },
    { id: 'productos', label: 'Productos', icon: 'prod2' },
    { id: 'configuracion', label: 'Configuración', icon: 'config' },
  ]

  const currentNavIdx = navItems.findIndex((i) => i.id === tab)
  const nextNavItem = currentNavIdx >= 0 && currentNavIdx < navItems.length - 1 ? navItems[currentNavIdx + 1] : null

  const jumpToNextSection = () => {
    if (!nextNavItem || !mainRef.current) return
    gsap.to(mainRef.current, {
      y: -18,
      opacity: 0,
      duration: 0.16,
      ease: 'power2.in',
      onComplete: () => {
        window.scrollTo(0, 0)
        setPullProgress(0)
        navigateTo(nextNavItem.id)
      },
    })
  }

  useGSAP(
    () => {
      if (!mainRef.current) return
      gsap.fromTo(
        mainRef.current,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.34, ease: 'power3.out', clearProps: 'transform' }
      )
    },
    { dependencies: [tab], scope: mainRef }
  )

  useEffect(() => {
    const isAtBottom = () =>
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10

    const onTouchStart = (e) => {
      if (isAtBottom() && nextNavItem) {
        touchStartYRef.current = e.touches[0].clientY
      } else {
        touchStartYRef.current = null
      }
    }

    const onTouchMove = (e) => {
      if (touchStartYRef.current === null || !nextNavItem) return
      if (!isAtBottom()) {
        setPullProgress(0)
        return
      }
      const delta = touchStartYRef.current - e.touches[0].clientY
      if (delta > 0) {
        setPullProgress(Math.min(100, Math.round((delta / 110) * 100)))
      } else {
        setPullProgress(0)
      }
    }

    const onTouchEnd = () => {
      if (touchStartYRef.current !== null && pullProgress >= 100 && nextNavItem) {
        jumpToNextSection()
      } else {
        setPullProgress(0)
      }
      touchStartYRef.current = null
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd)
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [nextNavItem, pullProgress])

  const meta = user?.user_metadata || {}
  const displayName =
    [meta.first_name, meta.last_name].filter(Boolean).join(' ') ||
    meta.full_name ||
    meta.name ||
    meta.username ||
    'Mi Cuenta'
  const currentAvatar = state.avatar || PRESET_AVATARS[0]?.src || '/logo.png'

  const renderOrderTimeline = () => (
    <div className="card">
      <div className="row-between">
        <div>
          <h3 className="card-title">Cronograma Automático de Producción</h3>
          <div className="card-sub">Ajuste en cascada · Horario 07:00–12:00 y 14:00–24:00</div>
        </div>
        <span className="badge badge-primary">{activeOrders.length} en cola</span>
      </div>

      {activeOrders.length === 0 ? (
        <div className="muted" style={{ padding: '24px 0', textAlign: 'center' }}>
          No hay pedidos activos. Toca <strong>+ Nuevo Pedido</strong> para comenzar.
        </div>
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
                      {order.clientName} — {order.productName}
                    </strong>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {product ? `${product.durationHours}h prod.` : ''} · {formatDateTime(order.startAt)} → {formatDateTime(order.endAt)}
                    </div>
                    {order.notes && (
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                        Nota: {order.notes}
                      </div>
                    )}
                  </div>
                  <span className={`badge ${idx === 0 ? 'badge-success' : 'badge-primary'}`}>
                    {idx === 0 ? 'En proceso' : `Tras ${prevName}`}
                  </span>
                </div>

                {rescheduleId === order.id ? (
                  <div style={{ marginTop: 8, background: '#f9fafb', padding: 10, borderRadius: 10 }}>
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
                        Recalcular cascada
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setRescheduleId(order.id)
                        setRescheduleValue(order.startAt.slice(0, 16))
                      }}
                    >
                      Reprogramar inicio
                    </button>
                    {pendingPay > 0 && (
                      <button className="btn btn-outline btn-sm" onClick={() => handleCompletePayment(order, 'cuenta')}>
                        Cobrar {formatCOP(pendingPay)}
                      </button>
                    )}
                    <button className="btn btn-primary btn-sm" onClick={() => handleMarkDelivered(order.id)}>
                      Entregado ✓
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )

  const renderInventoryPanel = () => (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 10 }}>
        <div>
          <h3 className="card-title">Inventario y Alertas Inteligentes</h3>
          <div className="card-sub">Descuento automático por pedido</div>
        </div>
        {lowMaterials.length > 0 && (
          <span className="badge badge-danger">{lowMaterials.length} alertas</span>
        )}
      </div>

      {activeOrders.length > 0 && (
        <div style={{ background: '#f9fafb', borderRadius: 10, padding: '10px 12px', marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Materiales en cola activa</div>
          {activeOrders.slice(0, 3).map((o) => {
            const recipe = state.products[o.productId]?.recipe || {}
            return (
              <div key={o.id} className="muted" style={{ fontSize: 12, marginTop: 3 }}>
                • <strong>{o.productName} ({o.clientName}):</strong>{' '}
                {Object.entries(recipe)
                  .map(([k, v]) => `${v} ${k}`)
                  .join(', ')}
              </div>
            )
          })}
        </div>
      )}

      {Object.values(state.materials).map((m) => {
        const maxRef = m.restockAmount || 100
        const pct = Math.min(100, Math.round((m.stock / maxRef) * 100))
        const isCritical = m.stock <= m.minAlert
        const isWarn = !isCritical && m.stock <= m.minAlert * 2
        const barColor = isCritical ? '#ef4444' : isWarn ? '#f59e0b' : '#5b5ce6'
        const badgeClass = isCritical ? 'badge-danger' : isWarn ? 'badge-warning' : 'badge-success'
        const badgeText = isCritical
          ? 'Stock crítico · Pedir'
          : isWarn
          ? 'Stock bajo'
          : `Suficiente (${m.stock})`

        return (
          <div key={m.id} style={{ paddingBottom: 12, marginBottom: 12, borderBottom: '1px solid var(--border)' }}>
            <div className="row-between">
              <strong style={{ fontSize: 13 }}>{m.name}</strong>
              <span className={`badge ${badgeClass}`}>{badgeText}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
            </div>
            <div className="row-between" style={{ marginTop: 6 }}>
              <span className="muted" style={{ fontSize: 11 }}>
                {m.stock} {m.unit} restantes (alerta ≤ {m.minAlert})
              </span>
              <button className="btn btn-outline btn-sm" onClick={() => handleRestock(m.id)}>
                + Reponer {m.restockAmount}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="layout">
      {drawerOpen && <div className="sidebar-backdrop" onClick={() => setDrawerOpen(false)} />}
      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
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

        <nav className="side-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`side-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => {
                navigateTo(item.id)
                setDrawerOpen(false)
              }}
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
            onClick={() => {
              navigateTo('perfil')
              setDrawerOpen(false)
            }}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="menu-dots-btn"
                onClick={() => setDrawerOpen((o) => !o)}
                aria-label="Abrir menú"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <div>
                <h1 className="page-title">Panel de Producción y Finanzas</h1>
                <div className="page-crumb">
                  {user.user_metadata?.company_name || 'My Balance'} / {tab === 'perfil' ? 'Perfil' : navItems.find((i) => i.id === tab)?.label}
                </div>
              </div>
            </div>
            <div className="topbar-actions">
              <input
                className="search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className={`sync-pill ${state.pendingSync ? 'pending' : 'ok'}`}>
                {state.pendingSync ? 'En teléfono' : 'Sincronizado'}
              </span>
              <button className="btn btn-primary" onClick={() => setShowNewOrder(!showNewOrder)}>
                {showNewOrder ? 'Cerrar' : '+ Nuevo Pedido'}
              </button>
            </div>
          </div>
        </header>

        <main className="container" ref={mainRef}>
          {toast && (
            <div className="card" style={{ background: '#111528', color: '#fff', padding: '10px 14px' }}>
              {toast}
            </div>
          )}

          {showNewOrder && (
            <form className="card" onSubmit={handleCreateOrder} style={{ borderColor: 'var(--primary)' }}>
              <h3 className="card-title">Agendar Nuevo Pedido</h3>
              <div className="grid-2">
                <div>
                  <label className="label">Cliente</label>
                  <input
                    className="input"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="label">Producto</label>
                  <select className="select" value={productId} onChange={(e) => setProductId(e.target.value)}>
                    {Object.values(state.products).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatCOP(p.price)} ({p.durationHours}h)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Abono recibido</label>
                  <input
                    className="input"
                    type="number"
                    value={deposit}
                    onChange={(e) => setDeposit(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Medio de pago</label>
                  <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="cuenta">Cuenta</option>
                    <option value="efectivo">Efectivo</option>
                  </select>
                </div>
              </div>
              <label className="label">Notas (opcional)</label>
              <input
                className="input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <button className="btn btn-primary" style={{ marginTop: 14, width: '100%' }} type="submit">
                Agendar en cola automática y descontar materiales
              </button>
            </form>
          )}

          {tab === 'panel' && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Inversión Disponible</span>
                    <span className="badge badge-primary">Material</span>
                  </div>
                  <div className="kpi-val">{formatCOP(totalInversion)}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Ganancias Netas</span>
                    <span className="badge badge-success">Libre</span>
                  </div>
                  <div className="kpi-val" style={{ color: 'var(--success-text)' }}>
                    {formatCOP(totalGanancia)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Por Cobrar</span>
                    <span className="badge badge-warning">Pendiente</span>
                  </div>
                  <div className="kpi-val">{formatCOP(totalPorCobrar)}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Pedidos en Cola</span>
                    <span className="badge badge-neutral">Activos</span>
                  </div>
                  <div className="kpi-val">{activeOrders.length} Pedidos</div>
                </div>
              </div>

              <div className="dash-grid">
                <div>
                  {renderOrderTimeline()}

                  <div className="card">
                    <h3 className="card-title">Finanzas y Abonos</h3>
                    <div className="card-sub">Desglose automático por pedido y últimos movimientos</div>
                    {activeOrders.slice(0, 3).map((o) => {
                      const pct = Math.round((o.paidAmount / o.totalPrice) * 100)
                      const pending = o.totalPrice - o.paidAmount
                      return (
                        <div key={o.id} style={{ marginTop: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                          <div className="row-between">
                            <strong style={{ fontSize: 13 }}>
                              {o.clientName} — {o.productName} ({formatCOP(o.totalPrice)})
                            </strong>
                            <span className="muted" style={{ fontSize: 12 }}>{pct}%</span>
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${pct}%`, background: '#5b5ce6' }} />
                          </div>
                          <div className="row-between" style={{ marginTop: 4, fontSize: 11, color: 'var(--muted)' }}>
                            <span>Abonado: {formatCOP(o.paidAmount)}</span>
                            <span>Pendiente entrega: {formatCOP(pending)}</span>
                          </div>
                        </div>
                      )
                    })}

                    <div style={{ marginTop: 10 }}>
                      {state.transactions.slice(0, 4).map((tx) => (
                        <div
                          key={tx.id}
                          className="row-between tx-row"
                          style={{ padding: '7px 8px', fontSize: 12 }}
                          onClick={() => setSelectedTx(tx)}
                        >
                          <span style={{ color: tx.type === 'ingreso' ? 'var(--success-text)' : 'var(--danger-text)', fontWeight: 600 }}>
                            {tx.type === 'ingreso' ? '+' : '-'}{formatCOP(tx.amount)} — {tx.desc}
                          </span>
                          <span className="muted">{tx.method} ›</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div>{renderInventoryPanel()}</div>
              </div>
            </>
          )}

          {tab === 'produccion' && (
            <>
              {renderOrderTimeline()}
              {deliveredOrders.length > 0 && (
                <div className="card">
                  <h3 className="card-title">Entregados ({deliveredOrders.length})</h3>
                  {deliveredOrders.slice(0, 10).map((o) => (
                    <div key={o.id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                      <span><strong>{o.clientName}</strong> — {o.productName}</span>
                      <span className="badge badge-success">Entregado</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'inventario' && renderInventoryPanel()}

          {tab === 'finanzas' && (
            <>
              <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                <div className="kpi-card">
                  <div className="kpi-top"><span>Inversión (Cuenta / Efectivo)</span></div>
                  <div className="kpi-val">{formatCOP(totalInversion)}</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Cuenta: {formatCOP(balances.inversionCuenta)} · Efectivo: {formatCOP(balances.inversionEfectivo)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top"><span>Ganancia (Cuenta / Efectivo)</span></div>
                  <div className="kpi-val" style={{ color: 'var(--success-text)' }}>{formatCOP(totalGanancia)}</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Cuenta: {formatCOP(balances.gananciaCuenta)} · Efectivo: {formatCOP(balances.gananciaEfectivo)}
                  </div>
                </div>
              </div>

              <form className="card" onSubmit={handleAddTransaction}>
                <h3 className="card-title">Registrar Ingreso o Egreso</h3>
                <div className="grid-2">
                  <div>
                    <label className="label">Tipo</label>
                    <select className="select" value={txType} onChange={(e) => setTxType(e.target.value)}>
                      <option value="egreso">Egreso (gasto)</option>
                      <option value="ingreso">Ingreso extra</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Bolsa</label>
                    <select className="select" value={txBucket} onChange={(e) => setTxBucket(e.target.value)}>
                      <option value="inversion">Inversión</option>
                      <option value="ganancia">Ganancia</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <label className="label">Monto</label>
                    <input
                      className="input"
                      type="number"
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Medio</label>
                    <select className="select" value={txMethod} onChange={(e) => setTxMethod(e.target.value)}>
                      <option value="cuenta">Cuenta</option>
                      <option value="efectivo">Efectivo</option>
                    </select>
                  </div>
                </div>
                <label className="label">Descripción</label>
                <input
                  className="input"
                  value={txDesc}
                  onChange={(e) => setTxDesc(e.target.value)}
                  required
                />
                <button className="btn btn-primary" style={{ marginTop: 12, width: '100%' }} type="submit">
                  Guardar movimiento
                </button>
              </form>

              <div className="card">
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <h3 className="card-title">Historial de Movimientos</h3>
                  <span className="muted" style={{ fontSize: 11 }}>Toca uno para ver comprobante</span>
                </div>
                {state.transactions.length === 0 ? (
                  <div className="muted" style={{ padding: '14px 0' }}>Sin movimientos aún.</div>
                ) : (
                  state.transactions.slice(0, 20).map((tx) => (
                    <div
                      key={tx.id}
                      className="row-between tx-row"
                      style={{ borderBottom: '1px solid var(--border)' }}
                      onClick={() => setSelectedTx(tx)}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{tx.desc}</div>
                        <div className="muted" style={{ fontSize: 11 }}>
                          {tx.bucket.toUpperCase()} · {tx.method} · {formatDateTime(tx.date)}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ color: tx.type === 'ingreso' ? 'var(--success-text)' : 'var(--danger-text)' }}>
                          {tx.type === 'ingreso' ? '+' : '-'}{formatCOP(tx.amount)}
                        </strong>
                        <div className="muted" style={{ fontSize: 10 }}>Ver recibo ›</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'productos' && (
            <div className="card">
              <h3 className="card-title">Catálogo y Recetas</h3>
              <div className="card-sub">Horario productivo: 07:00–12:00 y 14:00–24:00 (15h/día)</div>
              {Object.values(state.products).map((p) => (
                <div key={p.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="row-between">
                    <strong>{p.name}</strong>
                    <span className="badge badge-primary">{p.durationHours}h productivas</span>
                  </div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                    Precio: <strong>{formatCOP(p.price)}</strong> · Inversión: <strong>{formatCOP(p.investmentCost)}</strong> · Ganancia: <strong>{formatCOP(p.price - p.investmentCost)}</strong>
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Receta: {Object.entries(p.recipe).map(([k, v]) => `${v} ${k}`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'perfil' && (
            <ProfileView
              user={user}
              avatarSrc={state.avatar}
              onSelectAvatar={(src) =>
                setState((prev) => ({ ...prev, avatar: src, pendingSync: true }))
              }
              notify={notify}
            />
          )}

          {tab === 'configuracion' && (
            <SettingsView
              user={user}
              theme={state.theme}
              onChangeTheme={(nextTheme) =>
                setState((prev) => ({ ...prev, theme: nextTheme, pendingSync: true }))
              }
              onSignOut={onSignOut}
              notify={notify}
              onOpenPermissions={() => setShowPerms(true)}
            />
          )}

          {nextNavItem && (
            <div
              className={`next-section-pull ${pullProgress >= 100 ? 'ready' : ''}`}
              onClick={jumpToNextSection}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: pullProgress >= 100 ? 'var(--primary)' : 'var(--muted)' }}>
                {pullProgress >= 100
                  ? `Suelta para ir a ${nextNavItem.label}`
                  : `Desliza hacia arriba o toca para ir a ${nextNavItem.label}`}
              </div>
              <div className="next-section-pull-bar">
                <div className="next-section-pull-fill" style={{ width: `${pullProgress}%` }} />
              </div>
            </div>
          )}
        </main>
      </div>

      {showPerms && (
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
      )}

      {selectedTx && (
        <div className="modal-backdrop" onClick={() => setSelectedTx(null)}>
          <div className="receipt-card" onClick={(e) => e.stopPropagation()}>
            <div className={`receipt-badge ${selectedTx.type === 'ingreso' ? 'in' : 'out'}`}>
              {selectedTx.type === 'ingreso' ? '✓' : '↑'}
            </div>
            <div style={{ textAlign: 'center' }}>
              <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
                COMPROBANTE PERLADO
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4, letterSpacing: '-0.5px' }}>
                {selectedTx.type === 'ingreso' ? '+' : '-'}{formatCOP(selectedTx.amount)}
              </div>
              <span className={`badge ${selectedTx.type === 'ingreso' ? 'badge-success' : 'badge-danger'}`} style={{ marginTop: 6 }}>
                {selectedTx.type === 'ingreso' ? 'Ingreso aprobado' : 'Egreso registrado'}
              </span>
            </div>

            <div className="receipt-divider" />

            <div className="receipt-row">
              <span>{selectedTx.type === 'ingreso' ? 'Enviado por' : 'Pagado a / Concepto'}</span>
              <strong>{selectedTx.clientName || selectedTx.desc}</strong>
            </div>
            <div className="receipt-row">
              <span>Producto</span>
              <strong>{selectedTx.productName || 'Movimiento general'}</strong>
            </div>
            <div className="receipt-row">
              <span>Fecha y hora</span>
              <strong>{formatDateTime(selectedTx.date)}</strong>
            </div>
            <div className="receipt-row">
              <span>Bolsa</span>
              <strong style={{ textTransform: 'capitalize' }}>{selectedTx.bucket}</strong>
            </div>
            <div className="receipt-row">
              <span>Medio</span>
              <strong style={{ textTransform: 'capitalize' }}>{selectedTx.method}</strong>
            </div>
            <div className="receipt-row">
              <span>Descripción</span>
              <strong>{selectedTx.desc}</strong>
            </div>
            <div className="receipt-row">
              <span>Referencia</span>
              <strong style={{ fontSize: 11, color: 'var(--muted)' }}>{selectedTx.id}</strong>
            </div>

            <div className="receipt-divider" />

            <div className="row-between" style={{ gap: 8 }}>
              <button
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={async () => {
                  const blob = await generateReceiptBlob(selectedTx)
                  if (!blob) return
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `comprobante-perlado-${selectedTx.id}.png`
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
                  const blob = await generateReceiptBlob(selectedTx)
                  if (!blob) return
                  const file = new File([blob], `comprobante-perlado.png`, { type: 'image/png' })
                  if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                      await navigator.share({
                        files: [file],
                        title: 'Comprobante Perlado',
                      })
                    } catch {
                      // Usuario canceló compartir
                    }
                  } else {
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `comprobante-perlado-${selectedTx.id}.png`
                    a.click()
                    URL.revokeObjectURL(url)
                    notify('Imagen descargada para compartir')
                  }
                }}
              >
                Compartir
              </button>
              <button className="btn btn-outline" onClick={() => setSelectedTx(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
