// Módulo central de seguridad de My Balance
// Criptografía nativa Web Crypto (PBKDF2-HMAC-SHA256, AES-GCM), anti-fuerza bruta y sanitización.

const PBKDF2_ITERATIONS = 120000
const HASH_PREFIX = 'pbkdf2_v1$'
const ENC_PREFIX = 'aesgcm_v1$'

const COMMON_WEAK_PASSWORDS = new Set([
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password123',
  'qwerty',
  'qwerty123',
  'admin123',
  '11111111',
  '00000000',
  'abc12345',
  'contraseña',
  'mybalance',
  'mybalance123',
])

function bytesToBase64(bytes) {
  let bin = ''
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i])
  return btoa(bin)
}

function base64ToBytes(b64) {
  const bin = atob(String(b64 || ''))
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return arr
}

export function timingSafeEqual(a, b) {
  const strA = String(a || '')
  const strB = String(b || '')
  const len = Math.max(strA.length, strB.length)
  let diff = strA.length ^ strB.length
  for (let i = 0; i < len; i++) {
    diff |= (strA.charCodeAt(i) || 0) ^ (strB.charCodeAt(i) || 0)
  }
  return diff === 0
}

export function isHashedSecret(val) {
  return typeof val === 'string' && val.startsWith(HASH_PREFIX)
}

/**
 * Hashea una contraseña o PIN usando PBKDF2-HMAC-SHA256 con salt aleatorio de 16 bytes.
 */
export async function hashSecret(secret) {
  const raw = String(secret || '')
  if (!raw) return ''
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto no disponible en este entorno')
  }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(raw),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256
  )
  return `${HASH_PREFIX}${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(new Uint8Array(bits))}`
}

/**
 * Verifica un secreto contra un hash PBKDF2 (o texto plano legado para migración transparente).
 */
export async function verifySecret(secret, stored) {
  const raw = String(secret || '')
  const target = String(stored || '')
  if (!raw || !target) return false
  if (!target.startsWith(HASH_PREFIX)) {
    return timingSafeEqual(raw, target)
  }
  const parts = target.split('$')
  if (parts.length !== 4) return false
  const iterations = Number(parts[1]) || PBKDF2_ITERATIONS
  const salt = base64ToBytes(parts[2])
  const expectedB64 = parts[3]
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(raw),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  )
  return timingSafeEqual(bytesToBase64(new Uint8Array(bits)), expectedB64)
}

async function getDeviceWrappingKey() {
  const seed = `mb-sec-v1:${typeof window !== 'undefined' ? window.location.origin : 'local'}`
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed))
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export async function encryptPendingSecret(plain) {
  const raw = String(plain || '')
  if (!raw || typeof crypto === 'undefined' || !crypto.subtle) return ''
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await getDeviceWrappingKey()
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(raw)
  )
  return `${ENC_PREFIX}${bytesToBase64(iv)}$${bytesToBase64(new Uint8Array(cipher))}`
}

export async function decryptPendingSecret(encoded) {
  const val = String(encoded || '')
  if (!val) return ''
  if (!val.startsWith(ENC_PREFIX)) return val
  if (typeof crypto === 'undefined' || !crypto.subtle) return ''
  try {
    const parts = val.split('$')
    if (parts.length !== 3) return ''
    const iv = base64ToBytes(parts[1])
    const data = base64ToBytes(parts[2])
    const key = await getDeviceWrappingKey()
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
    return new TextDecoder().decode(plainBuf)
  } catch {
    return ''
  }
}

export async function sha256Hex(text) {
  if (typeof crypto === 'undefined' || !crypto.subtle) return ''
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text || '')))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Control anti-fuerza bruta con bloqueo progresivo persistente en localStorage.
 */
const RL_PREFIX = 'mb_rl_v1_'

export function getRateLimitState(scope) {
  try {
    const raw = localStorage.getItem(`${RL_PREFIX}${scope}`)
    if (!raw) return { attempts: 0, lockedUntil: 0 }
    const parsed = JSON.parse(raw)
    return {
      attempts: Number(parsed?.attempts) || 0,
      lockedUntil: Number(parsed?.lockedUntil) || 0,
    }
  } catch {
    return { attempts: 0, lockedUntil: 0 }
  }
}

export function getRateLimitRemainingSeconds(scope) {
  const st = getRateLimitState(scope)
  const diff = st.lockedUntil - Date.now()
  return diff > 0 ? Math.ceil(diff / 1000) : 0
}

export function recordFailedAttempt(scope, { maxBeforeLock = 5 } = {}) {
  const st = getRateLimitState(scope)
  const attempts = st.attempts + 1
  let lockMs = 0
  if (attempts >= maxBeforeLock + 5) {
    lockMs = 10 * 60 * 1000 // 10 min
  } else if (attempts >= maxBeforeLock + 2) {
    lockMs = 2 * 60 * 1000 // 2 min
  } else if (attempts >= maxBeforeLock) {
    lockMs = 30 * 1000 // 30s
  }
  const next = {
    attempts,
    lockedUntil: lockMs > 0 ? Date.now() + lockMs : 0,
  }
  try {
    localStorage.setItem(`${RL_PREFIX}${scope}`, JSON.stringify(next))
  } catch {
    // ignore
  }
  return {
    attempts,
    lockedSeconds: lockMs > 0 ? Math.ceil(lockMs / 1000) : 0,
  }
}

export function resetRateLimit(scope) {
  try {
    localStorage.removeItem(`${RL_PREFIX}${scope}`)
  } catch {
    // ignore
  }
}

/**
 * Evalúa fortaleza de contraseña para registro y cambio de clave.
 */
export function evaluatePasswordStrength(pwd) {
  const raw = String(pwd || '')
  const lower = raw.toLowerCase().trim()
  if (raw.length < 8) {
    return { valid: false, score: 1, label: 'Muy corta (mín. 8 caracteres)', color: '#ef4444' }
  }
  if (COMMON_WEAK_PASSWORDS.has(lower) || /^(.)\1+$/.test(raw)) {
    return { valid: false, score: 1, label: 'Contraseña demasiado común', color: '#ef4444' }
  }
  let score = 1
  if (raw.length >= 10) score += 1
  if (/[a-z]/.test(raw) && /[A-Z]/.test(raw)) score += 1
  if (/\d/.test(raw)) score += 1
  if (/[^a-zA-Z0-9]/.test(raw)) score += 1

  if (score <= 2) return { valid: true, score: 2, label: 'Aceptable (agrega mayúsculas o números)', color: '#f59e0b' }
  if (score === 3) return { valid: true, score: 3, label: 'Buena', color: '#10b981' }
  return { valid: true, score: 4, label: 'Muy segura', color: '#059669' }
}

/**
 * Sanitizadores de URLs, colores HEX, JSON anti-Prototype Pollution y CSV anti-Formula Injection.
 */
export function sanitizeHexColor(hex, fallback = '#15b881') {
  const str = String(hex || '').trim()
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(str) ? str : fallback
}

export function sanitizeImageUrl(url) {
  const str = String(url || '').trim()
  if (!str) return ''
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/i.test(str)) {
    return str
  }
  try {
    const parsed = new URL(str)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
  } catch {
    // invalid URL
  }
  return ''
}

export function stripDangerousKeys(value, depth = 0) {
  if (depth > 12 || value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1))
  }
  const clean = {}
  for (const [k, v] of Object.entries(value)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
    clean[k] = stripDangerousKeys(v, depth + 1)
  }
  return clean
}

export function sanitizeCsvCell(value) {
  const str = String(value ?? '')
  const trimmedStart = str.replace(/^[\s\uFEFF]+/, '')
  const safe = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${str}` : str
  return `"${safe.replace(/"/g, '""')}"`
}
