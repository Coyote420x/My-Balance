import { hashSecret, isHashedSecret, verifySecret } from './security'

const LOCK_KEY_PREFIX = 'mybalance_applock_'

function bufToBase64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

function base64ToBuf(b64) {
  const bin = atob(b64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return arr
}

export function getAppLockConfig(userId) {
  if (!userId) return { pinEnabled: false, pin: '', pinHash: '', biometricEnabled: false, credentialId: '' }
  try {
    const raw = localStorage.getItem(`${LOCK_KEY_PREFIX}${userId}`)
    if (!raw) return { pinEnabled: false, pin: '', pinHash: '', biometricEnabled: false, credentialId: '' }
    return {
      pinEnabled: false,
      pin: '',
      pinHash: '',
      biometricEnabled: false,
      credentialId: '',
      ...JSON.parse(raw),
    }
  } catch {
    return { pinEnabled: false, pin: '', pinHash: '', biometricEnabled: false, credentialId: '' }
  }
}

export async function saveAppLockConfig(userId, config) {
  if (!userId) return
  try {
    const next = { ...config }
    if (next.pin && !isHashedSecret(next.pin)) {
      next.pinHash = await hashSecret(next.pin)
      next.pin = ''
    } else if (!next.pinEnabled) {
      next.pin = ''
      next.pinHash = ''
    }
    localStorage.setItem(`${LOCK_KEY_PREFIX}${userId}`, JSON.stringify(next))
  } catch {
    // ignore quota errors
  }
}

export async function verifyAppLockPin(userId, enteredPin, configOverride) {
  const cfg = configOverride || getAppLockConfig(userId)
  const stored = cfg.pinHash || cfg.pin || ''
  if (!stored) return false
  const ok = await verifySecret(enteredPin, stored)
  // Migrar PIN legado en texto plano a PBKDF2 automáticamente al verificar
  if (ok && cfg.pin && !cfg.pinHash && userId) {
    await saveAppLockConfig(userId, { ...cfg, pin: enteredPin })
  }
  return ok
}

export function isBiometricSupported() {
  return typeof window !== 'undefined' && Boolean(window.PublicKeyCredential) && Boolean(navigator.credentials)
}

export async function registerBiometricLock(userId, email = 'usuario@mybalance.app') {
  if (!isBiometricSupported()) {
    throw new Error('Tu dispositivo o navegador no soporta desbloqueo biométrico.')
  }
  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const userIdBytes = new TextEncoder().encode(String(userId).slice(0, 32))
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'My Balance', id: window.location.hostname },
      user: {
        id: userIdBytes,
        name: email || 'usuario@mybalance.app',
        displayName: 'My Balance',
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },
        { alg: -257, type: 'public-key' },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
      },
      timeout: 60000,
    },
  })
  if (!cred) throw new Error('No se completó el registro de huella.')
  return bufToBase64(cred.rawId)
}

export async function verifyBiometricLock(credentialId) {
  if (!isBiometricSupported() || !credentialId) {
    throw new Error('Huella no disponible en este dispositivo.')
  }
  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          id: base64ToBuf(credentialId),
          type: 'public-key',
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  })
  return Boolean(assertion)
}
