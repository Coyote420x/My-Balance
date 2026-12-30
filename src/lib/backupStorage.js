import { stripDangerousKeys } from './security'

export const CLOUD_QUOTA_BYTES = 400 * 1024 // 400 KB por cuenta (400 MB / 1000 usuarios, dejando 100 MB libres en Supabase)
const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024 // Máximo 5 MB anti-DoS

const BACKUP_FORMAT = 'mybalance-backup'
const BACKUP_VERSION = 1

function utf8Bytes(obj) {
  try {
    const str = typeof obj === 'string' ? obj : JSON.stringify(obj ?? '')
    return new Blob([str]).size
  } catch {
    return 0
  }
}

export function formatBytes(bytes) {
  const n = Math.max(0, Number(bytes) || 0)
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(/\.0$/, '')} KB`
  return `${(n / (1024 * 1024)).toFixed(2).replace(/\.00$/, '')} MB`
}

export function computeCloudUsage(state = {}) {
  const ordersBytes = utf8Bytes({
    orders: state.orders || [],
    clients: state.clients || {},
    hiddenClients: state.hiddenClients || {},
  })
  const financeBytes = utf8Bytes({
    transactions: state.transactions || [],
    splitConfig: state.splitConfig || {},
  })
  const catalogBytes = utf8Bytes({
    materials: state.materials || {},
    products: state.products || {},
  })
  const settingsBytes = utf8Bytes({
    workSchedule: state.workSchedule || {},
    theme: state.theme || {},
    addons: state.addons || {},
    calendarNotes: state.calendarNotes || {},
    businessMode: state.businessMode || null,
  })

  const totalBytes = ordersBytes + financeBytes + catalogBytes + settingsBytes
  const pct = Math.min(100, Math.round((totalBytes / CLOUD_QUOTA_BYTES) * 100))
  const remainingBytes = Math.max(0, CLOUD_QUOTA_BYTES - totalBytes)

  const segments = [
    { id: 'orders', label: 'Pedidos y clientes', bytes: ordersBytes, color: '#60a5fa' },
    { id: 'finance', label: 'Historial financiero', bytes: financeBytes, color: '#a855f7' },
    { id: 'catalog', label: 'Inventario y productos', bytes: catalogBytes, color: '#2dd4bf' },
    { id: 'settings', label: 'Ajustes y notas', bytes: settingsBytes, color: '#f59e0b' },
  ]

  return {
    totalBytes,
    quotaBytes: CLOUD_QUOTA_BYTES,
    remainingBytes,
    pct,
    segments,
  }
}

export async function getDeviceStorageEstimate() {
  let localBytes = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k) continue
      const v = localStorage.getItem(k) || ''
      localBytes += (k.length + v.length) * 2
    }
  } catch {
    // ignore
  }

  let totalUsed = localBytes
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate()
      if (typeof est.usage === 'number' && est.usage > 0) {
        totalUsed = Math.max(localBytes, est.usage)
      }
    }
  } catch {
    // ignore
  }

  const cacheBytes = Math.max(0, totalUsed - localBytes)
  return { totalUsed, localBytes, cacheBytes }
}

export async function clearAppCache() {
  let clearedCount = 0
  try {
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(
        keys.map(async (k) => {
          const ok = await caches.delete(k)
          if (ok) clearedCount += 1
        })
      )
    }
  } catch {
    // ignore
  }
  return clearedCount
}

export function exportBackupFile(state = {}) {
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      businessMode: state.businessMode || 'create',
      materials: state.materials || {},
      products: state.products || {},
      orders: Array.isArray(state.orders) ? state.orders : [],
      transactions: Array.isArray(state.transactions) ? state.transactions : [],
      clients: state.clients || {},
      hiddenClients: state.hiddenClients || {},
      calendarNotes: state.calendarNotes || {},
      splitConfig: state.splitConfig || { inversionPct: 40, gananciaPct: 60 },
      workSchedule: state.workSchedule || {},
      theme: state.theme || {},
      addons: state.addons || { wholesale: false },
    },
  }

  const json = JSON.stringify(payload, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const dateStr = new Date().toISOString().slice(0, 10)
  const a = document.createElement('a')
  a.href = url
  a.download = `respaldo-mybalance-${dateStr}.json`
  a.click()
  URL.revokeObjectURL(url)
  return blob.size
}

export async function parseBackupFile(file) {
  if (!file) throw new Error('No se seleccionó ningún archivo')
  if (file.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error('El archivo de respaldo supera el límite máximo permitido (5 MB)')
  }
  const text = await file.text()
  let parsed
  try {
    parsed = stripDangerousKeys(JSON.parse(text))
  } catch {
    throw new Error('El archivo no es una copia de seguridad válida de My Balance')
  }

  if (!parsed || parsed.format !== BACKUP_FORMAT || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('Formato de respaldo no reconocido. Usa un archivo .mybalance válido')
  }

  const d = parsed.data
  return {
    businessMode: d.businessMode === 'resell' ? 'resell' : 'create',
    materials: d.materials && typeof d.materials === 'object' ? d.materials : {},
    products: d.products && typeof d.products === 'object' ? d.products : {},
    orders: Array.isArray(d.orders) ? d.orders : [],
    transactions: Array.isArray(d.transactions) ? d.transactions : [],
    clients: d.clients && typeof d.clients === 'object' ? d.clients : {},
    hiddenClients: d.hiddenClients && typeof d.hiddenClients === 'object' ? d.hiddenClients : {},
    calendarNotes: d.calendarNotes && typeof d.calendarNotes === 'object' ? d.calendarNotes : {},
    splitConfig: d.splitConfig && typeof d.splitConfig === 'object' ? d.splitConfig : { inversionPct: 40, gananciaPct: 60 },
    workSchedule: d.workSchedule && typeof d.workSchedule === 'object' ? d.workSchedule : undefined,
    theme: d.theme && typeof d.theme === 'object' ? d.theme : undefined,
    addons: d.addons && typeof d.addons === 'object' ? d.addons : { wholesale: false },
    exportedAt: parsed.exportedAt || null,
  }
}
