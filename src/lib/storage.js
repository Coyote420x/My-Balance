import { INITIAL_STATE } from './defaults'
import { supabase } from './supabase'

const STORAGE_KEY = 'perlado_app_state_v1'

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_STATE
    const parsed = JSON.parse(raw)
    return {
      ...INITIAL_STATE,
      ...parsed,
      materials: { ...INITIAL_STATE.materials, ...(parsed.materials || {}) },
      products: { ...INITIAL_STATE.products, ...(parsed.products || {}) },
    }
  } catch {
    return INITIAL_STATE
  }
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {
    console.error('Error saving local state', e)
  }
}

export async function fetchCloudState() {
  if (!navigator.onLine) return null
  try {
    const { data, error } = await supabase
      .from('perlado_state')
      .select('data, updated_at')
      .eq('id', 'main')
      .maybeSingle()
    if (error || !data?.data) return null
    return { ...INITIAL_STATE, ...data.data, pendingSync: false }
  } catch {
    return null
  }
}

export async function syncStateToCloud(state) {
  if (!navigator.onLine) return false
  try {
    const { error } = await supabase
      .from('perlado_state')
      .upsert({ id: 'main', data: { ...state, pendingSync: false }, updated_at: new Date().toISOString() })
    return !error
  } catch {
    return false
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
