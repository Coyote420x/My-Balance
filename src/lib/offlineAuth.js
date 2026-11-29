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

export function saveOfflineAccount({ id, email, password, metadata }) {
  const accounts = getOfflineAccounts()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanUser = String(metadata?.username || '').trim().toLowerCase()
  const cleanPhone = String(metadata?.phone_number || '').trim()

  const existingIdx = accounts.findIndex(
    (a) => a.id === id || (cleanEmail && a.email === cleanEmail)
  )

  const record = {
    id,
    email: cleanEmail,
    password,
    username: cleanUser,
    phone_number: cleanPhone,
    user_metadata: metadata || {},
    pendingCloudSignup: String(id).startsWith('offline_'),
  }

  if (existingIdx >= 0) {
    accounts[existingIdx] = { ...accounts[existingIdx], ...record }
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

export function loginOffline(identifier, password) {
  const raw = String(identifier || '').trim()
  const lower = raw.toLowerCase()
  const digitsOnly = raw.replace(/\D/g, '')
  const accounts = getOfflineAccounts()

  const found = accounts.find(
    (a) =>
      a.email === lower ||
      a.username === lower ||
      a.phone_number === raw ||
      (digitsOnly.length >= 7 && a.phone_number.replace(/\D/g, '').endsWith(digitsOnly))
  )

  if (!found) {
    return { error: 'No encontramos esa cuenta guardada sin internet.' }
  }
  if (found.password !== password) {
    return { error: 'Contraseña incorrecta.' }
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

export function registerOffline({ email, password, metadata }) {
  const conflict = checkOfflineConflict({
    email,
    phone: metadata?.phone_number,
    username: metadata?.username,
  })
  if (conflict) return { error: conflict }

  const id = `offline_${Date.now()}`
  const record = saveOfflineAccount({ id, email, password, metadata })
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
