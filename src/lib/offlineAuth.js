import {
  decryptPendingSecret,
  encryptPendingSecret,
  hashSecret,
  isHashedSecret,
  verifySecret,
} from './security'
import { loadLocalState, saveLocalState, syncStateToCloud } from './storage'
import { supabase } from './supabase'
import { logUserRegistration } from './userLog'

const OFFLINE_ACCOUNTS_KEY = 'my_balance_offline_accounts_v1'
const OFFLINE_SESSION_KEY = 'my_balance_offline_session_v1'

export function getOfflineAccounts() {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_ACCOUNTS_KEY) || '[]')
  } catch {
    return []
  }
}

function saveOfflineAccounts(accounts) {
  try {
    localStorage.setItem(OFFLINE_ACCOUNTS_KEY, JSON.stringify(accounts))
  } catch {
    // ignore storage errors
  }
}

export async function saveOfflineAccount({ id, email, password, metadata }) {
  const accounts = getOfflineAccounts()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanUser = String(metadata?.username || '').trim().toLowerCase()
  const cleanPhone = String(metadata?.phone_number || '').trim()

  const existingIdx = accounts.findIndex(
    (a) => a.id === id || (cleanEmail && a.email === cleanEmail)
  )

  const isPending = String(id).startsWith('offline_')
  let passwordHash = existingIdx >= 0 ? accounts[existingIdx].passwordHash || '' : ''
  let pendingSecret = existingIdx >= 0 ? accounts[existingIdx].pendingSecret || '' : ''

  if (password) {
    passwordHash = isHashedSecret(password) ? password : await hashSecret(password)
    pendingSecret = isPending ? await encryptPendingSecret(password) : ''
  }

  const record = {
    id,
    email: cleanEmail,
    passwordHash,
    ...(pendingSecret ? { pendingSecret } : {}),
    username: cleanUser,
    phone_number: cleanPhone,
    user_metadata: metadata || {},
    pendingCloudSignup: isPending,
  }

  if (existingIdx >= 0) {
    const merged = { ...accounts[existingIdx], ...record }
    delete merged.password // Eliminar cualquier contraseña en texto plano legada
    if (!isPending) delete merged.pendingSecret
    accounts[existingIdx] = merged
  } else {
    accounts.push(record)
  }
  saveOfflineAccounts(accounts)
  return record
}

export function checkOfflineConflict({ email, phone, username }) {
  const accounts = getOfflineAccounts()
  const cleanUser = String(username || '').trim().toLowerCase()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanPhone = String(phone || '').trim()

  if (cleanUser && accounts.some((a) => a.username === cleanUser)) {
    return 'Ese nombre de usuario ya está en uso. Elige otro.'
  }
  if (cleanPhone && accounts.some((a) => a.phone_number === cleanPhone)) {
    return 'Ese número de teléfono ya está registrado en otra cuenta.'
  }
  if (cleanEmail && accounts.some((a) => a.email === cleanEmail)) {
    return 'Ese correo electrónico ya está registrado.'
  }
  return null
}

export async function loginOffline(identifier, password) {
  const raw = String(identifier || '').trim()
  const lower = raw.toLowerCase()
  const digitsOnly = raw.replace(/\D/g, '')
  const accounts = getOfflineAccounts()

  const idx = accounts.findIndex(
    (a) =>
      a.email === lower ||
      a.username === lower ||
      a.phone_number === raw ||
      (digitsOnly.length >= 7 && String(a.phone_number || '').replace(/\D/g, '').endsWith(digitsOnly))
  )

  if (idx < 0) {
    return { error: 'Credenciales incorrectas o cuenta no guardada en este dispositivo.' }
  }

  const found = accounts[idx]
  const storedSecret = found.passwordHash || found.password || ''
  const ok = await verifySecret(password, storedSecret)
  if (!ok) {
    return { error: 'Credenciales incorrectas.' }
  }

  // Migración transparente: si todavía existía en texto plano, hashear y borrar plaintext
  if (found.password || !isHashedSecret(found.passwordHash)) {
    accounts[idx] = {
      ...found,
      passwordHash: await hashSecret(password),
    }
    delete accounts[idx].password
    saveOfflineAccounts(accounts)
  }

  const user = {
    id: found.id,
    email: found.email,
    user_metadata: found.user_metadata,
    isOffline: true,
  }
  setOfflineSession(user)
  return { user }
}

export async function registerOffline({ email, password, metadata }) {
  const conflict = checkOfflineConflict({
    email,
    phone: metadata?.phone_number,
    username: metadata?.username,
  })
  if (conflict) return { error: conflict }

  const id = `offline_${Date.now()}`
  const record = await saveOfflineAccount({ id, email, password, metadata })
  const user = {
    id: record.id,
    email: record.email,
    user_metadata: record.user_metadata,
    isOffline: true,
  }
  setOfflineSession(user)
  return { user }
}

export function getOfflineSession() {
  try {
    const raw = localStorage.getItem(OFFLINE_SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setOfflineSession(user) {
  try {
    if (user) {
      localStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(user))
    } else {
      localStorage.removeItem(OFFLINE_SESSION_KEY)
    }
  } catch {
    // ignore
  }
}

export async function syncPendingOfflineAccounts() {
  if (!navigator.onLine) return
  const accounts = getOfflineAccounts()
  const pending = accounts.filter(
    (a) => a.pendingCloudSignup && a.email && (a.pendingSecret || a.password)
  )
  if (pending.length === 0) return

  let changed = false
  for (const acc of pending) {
    try {
      const plainPwd = acc.pendingSecret
        ? await decryptPendingSecret(acc.pendingSecret)
        : acc.password
      if (!plainPwd) continue

      const { data, error } = await supabase.auth.signUp({
        email: acc.email,
        password: plainPwd,
        options: { data: acc.user_metadata || {} },
      })
      if (!error && data?.user) {
        const oldId = acc.id
        const newId = data.user.id
        const localData = loadLocalState(oldId)
        saveLocalState(localData, newId)
        await syncStateToCloud(localData, newId)
        await logUserRegistration(data.user, 'app')

        acc.id = newId
        acc.pendingCloudSignup = false
        delete acc.pendingSecret
        delete acc.password
        changed = true

        const currentSess = getOfflineSession()
        if (currentSess?.id === oldId) {
          setOfflineSession({
            id: newId,
            email: data.user.email,
            user_metadata: data.user.user_metadata,
          })
        }
      }
    } catch {
      // Reintentará cuando haya mejor conexión
    }
  }
  if (changed) saveOfflineAccounts(accounts)
}
