import { computeCloudUsage, CLOUD_QUOTA_BYTES } from './backupStorage'
import { INITIAL_STATE } from './defaults'
import { supabase } from './supabase'

const getStorageKey = (userId) => `my_balance_state_${userId || 'local'}`

export function loadLocalState(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId))
    if (!raw) return INITIAL_STATE
    const parsed = JSON.parse(raw)
    return {
      ...INITIAL_STATE,
      ...parsed,
      materials: parsed.materials || {},
      products: parsed.products || {},
      splitConfig: {
        ...INITIAL_STATE.splitConfig,
        ...(parsed.splitConfig || {}),
      },
      workSchedule: {
        ...INITIAL_STATE.workSchedule,
        ...(parsed.workSchedule || {}),
      },
    }
  } catch {
    return INITIAL_STATE
  }
}

export function saveLocalState(state, userId) {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(state))
  } catch (e) {
    console.error('Error saving local state', e)
  }
}

export async function fetchCloudState(userId) {
  if (!navigator.onLine || !userId) return null
  try {
    const { data, error } = await supabase
      .from('mybalance_state')
      .select('data, updated_at')
      .eq('id', userId)
      .maybeSingle()
    if (error || !data?.data) return null
    return { ...INITIAL_STATE, ...data.data, pendingSync: false }
  } catch {
    return null
  }
}

export async function syncStateToCloud(state, userId) {
  if (!navigator.onLine || !userId) return { ok: false, reason: 'offline' }
  try {
    // No subir fotos base64 pesadas a la nube (se conservan localmente en el dispositivo)
    const isHeavyAvatar = typeof state.avatar === 'string' && state.avatar.startsWith('data:image/')
    const cloudPayload = {
      ...state,
      avatar: isHeavyAvatar ? null : state.avatar,
      pendingSync: false,
    }
    const { totalBytes } = computeCloudUsage(cloudPayload)
    if (totalBytes > CLOUD_QUOTA_BYTES) {
      return { ok: false, reason: 'quota_full', totalBytes }
    }
    const { error } = await supabase
      .from('mybalance_state')
      .upsert({
        id: userId,
        data: cloudPayload,
        updated_at: new Date().toISOString(),
      })
    return { ok: !error, reason: error ? 'error' : null, totalBytes }
  } catch {
    return { ok: false, reason: 'error' }
  }
}

export function formatCOP(amount) {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(num)
}
