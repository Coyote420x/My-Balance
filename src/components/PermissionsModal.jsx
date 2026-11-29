import { useState } from 'react'

export default function PermissionsModal({ onClose, notify }) {
  const [notifStatus, setNotifStatus] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  )
  const [camStatus, setCamStatus] = useState('pending')
  const [storageStatus, setStorageStatus] = useState('pending')

  const askNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported')
      return
    }
    try {
      const res = await Notification.requestPermission()
      setNotifStatus(res)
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
      notify('Permiso de cámara concedido')
    } catch {
      setCamStatus('denied')
    }
  }

  const askStorage = async () => {
    try {
      if (navigator.storage?.persist) {
        const granted = await navigator.storage.persist()
        setStorageStatus(granted ? 'granted' : 'granted-local')
      } else {
        setStorageStatus('granted-local')
      }
      notify('Almacenamiento offline activado')
    } catch {
      setStorageStatus('granted-local')
    }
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
          <div>
            <strong style={{ fontSize: 13 }}>🔔 Notificaciones</strong>
            <div className="muted" style={{ fontSize: 11 }}>Alertas de entregas y materiales bajos</div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${notifStatus === 'granted' ? 'btn-outline' : 'btn-primary'}`}
            onClick={askNotifications}
            disabled={notifStatus === 'granted'}
          >
            {notifStatus === 'granted' ? 'Activo ✓' : 'Permitir'}
          </button>
        </div>

        <div className="perm-item">
          <div>
            <strong style={{ fontSize: 13 }}>📷 Cámara y Galería</strong>
            <div className="muted" style={{ fontSize: 11 }}>Para subir tu foto de perfil</div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${camStatus === 'granted' ? 'btn-outline' : 'btn-primary'}`}
            onClick={askCamera}
            disabled={camStatus === 'granted'}
          >
            {camStatus === 'granted' ? 'Activo ✓' : 'Permitir'}
          </button>
        </div>

        <div className="perm-item">
          <div>
            <strong style={{ fontSize: 13 }}>💾 Almacenamiento offline</strong>
            <div className="muted" style={{ fontSize: 11 }}>Proteger tus datos cuando no haya señal</div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${storageStatus !== 'pending' ? 'btn-outline' : 'btn-primary'}`}
            onClick={askStorage}
            disabled={storageStatus !== 'pending'}
          >
            {storageStatus !== 'pending' ? 'Activo ✓' : 'Permitir'}
          </button>
        </div>

        <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>
          Continuar a My Balance
        </button>
      </div>
    </div>
  )
}
