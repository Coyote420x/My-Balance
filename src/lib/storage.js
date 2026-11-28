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

export async function syncStateToCloud(state) {
  if (!navigator.onLine) return false
  try {
    const { error } = await supabase
      .from('perlado_state')
      .upsert({ id: 'main', data: state, updated_at: new Date().toISOString() })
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
