import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  clearAppCache,
  computeCloudUsage,
  exportBackupFile,
  formatBytes,
  getDeviceStorageEstimate,
  parseBackupFile,
} from '../lib/backupStorage'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'

export default function StorageDataSection({ appState, onRestoreBackup, notify }) {
  const [deviceInfo, setDeviceInfo] = useState({ totalUsed: 0, localBytes: 0, cacheBytes: 0 })
  const [clearingCache, setClearingCache] = useState(false)
  const [pendingRestore, setPendingRestore] = useState(null)
  const fileInputRef = useRef(null)
  const donutRef = useRef(null)

  const cloud = useMemo(() => computeCloudUsage(appState), [appState])

  const refreshDeviceStorage = async () => {
    const info = await getDeviceStorageEstimate()
    setDeviceInfo(info)
  }

  useEffect(() => {
    refreshDeviceStorage()
  }, [cloud.totalBytes])

  useGSAP(
    () => {
      if (!donutRef.current) return
      const arcs = donutRef.current.querySelectorAll('.cloud-donut-arc')
      if (arcs.length === 0) return
      gsap.fromTo(
        arcs,
        { strokeDashoffset: (i, el) => Number(el.dataset.len || 0) },
        { strokeDashoffset: 0, duration: 0.65, stagger: 0.06, ease: 'power3.out' }
      )
    },
    { dependencies: [cloud.totalBytes] }
  )

  const radius = 56
  const circumference = 2 * Math.PI * radius
  let accOffset = 0
  const arcsData = cloud.segments
    .filter((s) => s.bytes > 0)
    .map((seg) => {
      const segLen = Math.max(4, (seg.bytes / cloud.quotaBytes) * circumference)
      const dashArray = `${segLen} ${circumference}`
      const rotateDeg = (accOffset / circumference) * 360 - 90
      accOffset += segLen
      return { ...seg, segLen, dashArray, rotateDeg }
    })

  const handleClearCache = async () => {
    vibrateSoft(10)
    setClearingCache(true)
    await clearAppCache()
    await refreshDeviceStorage()
    setClearingCache(false)
    notify('Caché del dispositivo limpiada')
  }

  const handleExport = () => {
    vibrateSoft(10)
    const size = exportBackupFile(appState)
    notify(`Copia descargada (${formatBytes(size)})`)
  }

  const handleSelectFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = await parseBackupFile(file)
      setPendingRestore({ ...parsed, fileName: file.name })
    } catch (err) {
      notify(err.message || 'No se pudo leer el archivo de respaldo')
    }
  }

  return (
    <div className="card" data-tour="config-datos">
      <h3 className="card-title">Datos y Almacenamiento</h3>
      <div className="card-sub">Uso en la nube, espacio del dispositivo y copias de seguridad</div>

      {/* Gráfica circular de almacenamiento en la nube (200 KB por cuenta) */}
      <div
        className="color-row"
        style={{
          marginTop: 12,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          padding: 14,
        }}
      >
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 13, color: 'var(--text)' }}>Almacenamiento en la nube</strong>
          <span className={`badge ${cloud.pct >= 85 ? 'badge-danger' : 'badge-primary'}`}>
            {cloud.pct}% usado
          </span>
        </div>

        <div style={{ position: 'relative', width: 156, height: 156 }}>
          <svg ref={donutRef} viewBox="0 0 150 150" width="156" height="156">
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="var(--border)"
              strokeWidth="18"
            />
            {arcsData.map((arc) => (
              <circle
                key={arc.id}
                className="cloud-donut-arc"
                data-len={arc.segLen}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth="18"
                strokeDasharray={arc.dashArray}
                strokeLinecap="butt"
                transform={`rotate(${arc.rotateDeg} 75 75)`}
              />
            ))}
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <strong style={{ fontSize: 21, lineHeight: 1.1, color: 'var(--text)' }}>{cloud.pct}%</strong>
            <span className="muted" style={{ fontSize: 10.5, marginTop: 2 }}>
              {formatBytes(cloud.totalBytes)} / {formatBytes(cloud.quotaBytes)}
            </span>
          </div>
        </div>

        <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr', gap: 8, fontSize: 12 }}>
          {cloud.segments.map((s) => (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
              <span className="muted" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.label}
              </span>
              <strong style={{ color: 'var(--text)' }}>{formatBytes(s.bytes)}</strong>
            </div>
          ))}
        </div>

        {cloud.pct >= 100 ? (
          <div style={{ fontSize: 11.5, color: 'var(--danger-text)', width: '100%', textAlign: 'center', fontWeight: 600 }}>
            Nube llena (400 KB). Los nuevos cambios se están guardando únicamente en este dispositivo. Descarga una copia de seguridad.
          </div>
        ) : cloud.pct >= 85 && (
          <div style={{ fontSize: 11.5, color: 'var(--warning-text)', width: '100%', textAlign: 'center' }}>
            Te estás acercando al límite de tu nube. Te recomendamos descargar una copia de seguridad.
          </div>
        )}
      </div>

      {/* Almacenamiento usado en el dispositivo + Borrar caché */}
      <div className="color-row" style={{ marginTop: 10 }}>
        <div className="row-between" style={{ gap: 10, alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: 13, color: 'var(--text)' }}>Almacenamiento del dispositivo</strong>
            <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
              Total ocupado en este celular: <strong style={{ color: 'var(--text)' }}>{formatBytes(deviceInfo.totalUsed)}</strong>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={clearingCache}
            onClick={handleClearCache}
            style={{ whiteSpace: 'nowrap' }}
          >
            {clearingCache ? 'Limpiando...' : 'Borrar caché'}
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
            marginTop: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--border)',
          }}
        >
          <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2, rgba(148, 163, 184, 0.08))' }}>
            <div className="muted" style={{ fontSize: 11 }}>Almacenamiento usado</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>
              {formatBytes(deviceInfo.localBytes)}
            </div>
            <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
              Tus pedidos, clientes y fotos guardados
            </div>
          </div>

          <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2, rgba(148, 163, 184, 0.08))' }}>
            <div className="muted" style={{ fontSize: 11 }}>Caché</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>
              {formatBytes(deviceInfo.cacheBytes)}
            </div>
            <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
              Archivos temporales (se pueden borrar sin perder datos)
            </div>
          </div>
        </div>
      </div>

      {/* Copia de seguridad (.mybalance) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleExport}>
          Descargar copia
        </button>
        <button
          type="button"
          className="btn btn-outline"
          style={{ flex: 1 }}
          onClick={() => fileInputRef.current?.click()}
        >
          Restaurar archivo
        </button>
        <input
          ref={fileInputRef}
          type="file"
          style={{ display: 'none' }}
          onChange={handleSelectFile}
        />
      </div>

      {pendingRestore && (
        <div className="modal-backdrop" onClick={(e) => suctionClose(e, () => setPendingRestore(null))}>
          <div className="receipt-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="card-title" style={{ color: 'var(--warning-text)' }}>
              Restaurar copia de seguridad
            </h3>
            {pendingRestore.fileName && (
              <div
                style={{
                  marginTop: 8,
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--surface-sub)',
                  border: '1px solid var(--border)',
                  fontSize: 12,
                  color: 'var(--text)',
                  wordBreak: 'break-all',
                }}
              >
                <span className="muted">Archivo seleccionado: </span>
                <strong>{pendingRestore.fileName}</strong>
              </div>
            )}
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
              Se cargarán los productos, inventario, pedidos, historial financiero, calendario, horario y tema del archivo.
            </p>
            <div
              style={{
                background: 'var(--warning-soft)',
                color: 'var(--warning-text)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 12,
                lineHeight: 1.45,
                marginTop: 8,
              }}
            >
              <strong>Importante:</strong> Esto solo restaura la información operativa. No cambiará el nombre de tu empresa, tu perfil, tu usuario, contraseña, clave PIN ni huella táctil de esta cuenta.
            </div>
            <div className="row-between" style={{ marginTop: 16, gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={(e) => suctionClose(e, () => setPendingRestore(null))}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={(e) =>
                  suctionClose(e, () => {
                    onRestoreBackup?.(pendingRestore)
                    setPendingRestore(null)
                  })
                }
              >
                Sí, restaurar datos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
