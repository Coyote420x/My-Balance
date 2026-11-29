import { useEffect, useState } from 'react'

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
  const [notifStatus, setNotifStatus] = useState(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') return 'granted'
    return readSavedPerms(userId).notif || (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')
  })
  const [camStatus, setCamStatus] = useState(() => readSavedPerms(userId).cam || 'pending')
  const [storageStatus, setStorageStatus] = useState(() => readSavedPerms(userId).storage || 'pending')

  useEffect(() => {
    if (navigator.storage?.persisted) {
      navigator.storage.persisted().then((persisted) => {
        if (persisted) {
          setStorageStatus('granted')
          savePerms(userId, { storage: 'granted' })
        }
      })
    }
  }, [userId])

  const askNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported')
      return
    }
    try {
      const res = await Notification.requestPermission()
      setNotifStatus(res)
      savePerms(userId, { notif: res })
      if (res === 'granted') notify('Notificaciones activadas')
    } catch {
      setNotifStatus('denied')
    }
  }

  const askCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamStatus('unsupported')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      stream.getTracks().forEach((t) => t.stop())
      setCamStatus('granted')
      savePerms(userId, { cam: 'granted' })
      notify('Permiso de cámara concedido')
    } catch {
      setCamStatus('denied')
    }
  }

  const askStorage = async () => {
    try {
      if (navigator.storage?.persist) {
        const granted = await navigator.storage.persist()
        const status = granted ? 'granted' : 'granted-local'
        setStorageStatus(status)
        savePerms(userId, { storage: status })
      } else {
        setStorageStatus('granted-local')
        savePerms(userId, { storage: 'granted-local' })
      }
      notify('Almacenamiento offline activado')
    } catch {
      setStorageStatus('granted-local')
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
    <div className="modal-backdrop">
      <div className="receipt-card" style={{ maxWidth: 410 }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <img src="/logo.png" alt="My Balance" style={{ width: 48, height: 48, borderRadius: 12, marginBottom: 8 }} />
          <h3 className="card-title">Permisos de la aplicación</h3>
          <div className="card-sub">
            Activa estos permisos para notificaciones, foto de perfil y guardado sin internet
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
              <div className="muted" style={{ fontSize: 11 }}>Alertas de entregas y materiales bajos</div>
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${notifStatus === 'granted' ? 'btn-outline' : 'btn-primary'}`}
            onClick={askNotifications}
            disabled={notifStatus === 'granted'}
          >
            {notifStatus === 'granted' ? 'Activo' : 'Permitir'}
          </button>
        </div>

        <div className="perm-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg {...iconProps}>
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <div>
              <strong style={{ fontSize: 13 }}>Cámara y Galería</strong>
              <div className="muted" style={{ fontSize: 11 }}>Para subir tu foto de perfil</div>
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${camStatus === 'granted' ? 'btn-outline' : 'btn-primary'}`}
            onClick={askCamera}
            disabled={camStatus === 'granted'}
          >
            {camStatus === 'granted' ? 'Activo' : 'Permitir'}
          </button>
        </div>

        <div className="perm-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg {...iconProps}>
              <ellipse cx="12" cy="5" rx="9" ry="3" />
              <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
              <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
            </svg>
            <div>
              <strong style={{ fontSize: 13 }}>Almacenamiento offline</strong>
              <div className="muted" style={{ fontSize: 11 }}>Proteger tus datos cuando no haya señal</div>
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${storageStatus !== 'pending' ? 'btn-outline' : 'btn-primary'}`}
            onClick={askStorage}
            disabled={storageStatus !== 'pending'}
          >
            {storageStatus !== 'pending' ? 'Activo' : 'Permitir'}
          </button>
        </div>

        <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>
          Continuar a My Balance
        </button>
      </div>
    </div>
  )
}
