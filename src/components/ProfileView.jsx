import { useRef, useState } from 'react'
import { compressImageToDataUrl, PRESET_AVATARS } from '../lib/avatars'
import ProLockedWrap from './ProLockedWrap'

export default function ProfileView({ user, avatarSrc, isPro = false, onRequirePro, onSelectAvatar, notify }) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  const meta = user?.user_metadata || {}
  const fullName =
    [meta.first_name, meta.last_name].filter(Boolean).join(' ') ||
    meta.full_name ||
    meta.name ||
    meta.username ||
    'Usuario'

  const currentSrc = avatarSrc || PRESET_AVATARS[0]?.src || '/logo.png'

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const dataUrl = await compressImageToDataUrl(file, 256)
      onSelectAvatar(dataUrl)
      notify('Foto de perfil actualizada')
    } catch {
      notify('No se pudo cargar esa imagen')
    }
    setUploading(false)
    e.target.value = ''
  }

  return (
    <div className="card" data-tour="card-perfil">
      <div className="profile-hero">
        <img src={currentSrc} alt={fullName} className="profile-avatar-lg" />
        <h2 style={{ margin: '12px 0 2px', fontSize: 20, fontWeight: 800 }}>{fullName}</h2>
        <div className="muted" style={{ fontSize: 13 }}>
          {meta.username ? `@${meta.username}` : user?.email}
          {meta.company_name ? ` · ${meta.company_name}` : ''}
        </div>
        <div style={{ marginTop: 8 }}>
          {isPro ? (
            <span
              className="badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(14, 181, 125, 0.14)',
                color: '#0EB57D',
                border: '1px solid rgba(14, 181, 125, 0.42)',
                fontWeight: 800,
                padding: '5px 12px',
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
              </svg>
              <span>Plan Pro</span>
            </span>
          ) : (
            <span className="badge badge-neutral">Plan Básico</span>
          )}
        </div>
      </div>

      <div className="receipt-divider" />

      <h3 className="card-title" style={{ marginBottom: 4 }}>Elige tu foto de perfil</h3>
      <div className="card-sub" style={{ marginBottom: 12 }}>
        Sube una foto desde tu galería o elige una de las opciones
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="avatar-grid">
        <ProLockedWrap
          locked={!isPro}
          onLockedClick={() => onRequirePro?.('Subir foto personalizada')}
          style={{ borderRadius: 12 }}
        >
          <button
            type="button"
            className="avatar-upload-btn"
            style={{ width: '100%', height: '100%' }}
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <span style={{ fontSize: 11, fontWeight: 700 }}>
              {uploading ? 'Subiendo...' : 'Subir foto'}
            </span>
          </button>
        </ProLockedWrap>

        {PRESET_AVATARS.map((av) => {
          const isSelected = currentSrc === av.src
          const btn = (
            <button
              key={av.id}
              type="button"
              className={`avatar-option ${isSelected ? 'selected' : ''}`}
              style={av.isPro ? { width: '100%', height: '100%' } : undefined}
              onClick={() => {
                if (av.isPro && !isPro) {
                  onRequirePro?.('Los personajes exclusivos de perfil')
                  return
                }
                onSelectAvatar(av.src)
                notify('Foto de perfil actualizada')
              }}
            >
              <img src={av.src} alt={av.id} loading="lazy" decoding="async" />
              {isSelected && (
                <span className="avatar-check-overlay" aria-label="Seleccionada">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              )}
            </button>
          )

          if (!av.isPro) return btn

          return (
            <ProLockedWrap
              key={av.id}
              locked={!isPro}
              reflectiveWhenUnlocked
              onLockedClick={() => onRequirePro?.('Los personajes exclusivos de perfil')}
              style={{ borderRadius: 12 }}
            >
              {btn}
            </ProLockedWrap>
          )
        })}
      </div>
    </div>
  )
}
