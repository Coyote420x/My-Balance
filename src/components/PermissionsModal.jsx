import { useEffect, useState } from 'react'
import { suctionClose } from '../lib/modalSuction'

function readSavedPerms(userId) {
  try {
    return JSON.parse(localStorage.getItem(`my_balance_perms_state_${userId}`) || '{}')
  } catch {
    return {}
  }
}

function savePerms(userId, patch) {
  try {
    const prev = readSavedPerms(userId)
    localStorage.setItem(`my_balance_perms_state_${userId}`, JSON.stringify({ ...prev, ...patch }))
  } catch {
    // ignore
  }
}

export default function PermissionsModal({ userId, onClose, notify }) {
  const [notifEnabled, setNotifEnabled] = useState(() => {
    const saved = readSavedPerms(userId)
    if (saved.notif === 'off') return false
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') return true
    return saved.notif === 'granted'
  })
  const [camEnabled, setCamEnabled] = useState(() => readSavedPerms(userId).cam === 'granted')
  const [storageEnabled, setStorageEnabled] = useState(() => {
    const saved = readSavedPerms(userId).storage
    return saved === 'granted' || saved === 'granted-local'
  })

  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'camera' }).then((res) => {
        if (res.state === 'denied') {
          setCamEnabled(false)
          savePerms(userId, { cam: 'denied' })
        }
      }).catch(() => {})
    }
  }, [userId])

  const handleToggleNotifications = async (checked) => {
    if (!checked) {
      setNotifEnabled(false)
      savePerms(userId, { notif: 'off' })
      notify('Notificaciones desactivadas')
      return
    }
    if (typeof Notification === 'undefined') {
      notify('Tu navegador no soporta notificaciones')
      return
    }
    try {
      const res = await Notification.requestPermission()
      if (res === 'granted') {
        setNotifEnabled(true)
        savePerms(userId, { notif: 'granted' })
        notify('Notificaciones activadas')
      } else {
        setNotifEnabled(false)
        savePerms(userId, { notif: res })
        notify('Permiso de notificaciones denegado en el sistema')
      }
    } catch {
      setNotifEnabled(false)
      notify('No se pudo solicitar el permiso de notificaciones')
    }
  }

  const handleToggleCamera = async (checked) => {
    if (!checked) {
      setCamEnabled(false)
      savePerms(userId, { cam: 'off' })
      notify('Permiso de cámara desactivado')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('Tu navegador no soporta acceso a la cámara')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      stream.getTracks().forEach((t) => t.stop())
      setCamEnabled(true)
      savePerms(userId, { cam: 'granted' })
      notify('Permiso de cámara concedido')
    } catch {
      setCamEnabled(false)
      savePerms(userId, { cam: 'denied' })
      notify('Permiso de cámara denegado en el sistema')
    }
  }

  const handleToggleStorage = async (checked) => {
    if (!checked) {
      setStorageEnabled(false)
      savePerms(userId, { storage: 'off' })
      notify('Almacenamiento offline desactivado')
      return
    }
    try {
      if (navigator.storage?.persist) {
        const granted = await navigator.storage.persist()
        const status = granted ? 'granted' : 'granted-local'
        setStorageEnabled(true)
        savePerms(userId, { storage: status })
      } else {
        setStorageEnabled(true)
        savePerms(userId, { storage: 'granted-local' })
      }
      notify('Almacenamiento offline activado')
    } catch {
      setStorageEnabled(true)
      savePerms(userId, { storage: 'granted-local' })
    }
  }

  const iconProps = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div className="receipt-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <img src="/logo.png" alt="My Balance" style={{ width: 48, height: 48, borderRadius: 12, marginBottom: 8 }} />
          <h3 className="card-title">Permisos de la aplicación</h3>
          <div className="card-sub">
            Activa o desactiva cada permiso según tu preferencia
          </div>
        </div>

        <div className="perm-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg {...iconProps}>
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <div>
              <strong style={{ fontSize: 13 }}>Notificaciones</strong>
              <div className="muted" style={{ fontSize: 11 }}>Solicita permiso del sistema para alertas</div>
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={notifEnabled}
              onChange={(e) => handleToggleNotifications(e.target.checked)}
            />
            <span className="switch-slider" />
          </label>
        </div>

        <div className="perm-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg {...iconProps}>
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <div>
              <strong style={{ fontSize: 13 }}>Cámara</strong>
              <div className="muted" style={{ fontSize: 11 }}>Solicita permiso del sistema para tomar fotos</div>
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={camEnabled}
              onChange={(e) => handleToggleCamera(e.target.checked)}
            />
            <span className="switch-slider" />
          </label>
        </div>

        <div className="perm-item" style={{ borderBottom: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg {...iconProps}>
              <ellipse cx="12" cy="5" rx="9" ry="3" />
              <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
              <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
            </svg>
            <div>
              <strong style={{ fontSize: 13 }}>Almacenamiento offline</strong>
              <div className="muted" style={{ fontSize: 11 }}>Guardado local sin internet (gestión interna)</div>
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={storageEnabled}
              onChange={(e) => handleToggleStorage(e.target.checked)}
            />
            <span className="switch-slider" />
          </label>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginTop: 14 }}
          onClick={(e) => suctionClose(e, onClose)}
        >
          Listo
        </button>
      </div>
    </div>
  )
}
