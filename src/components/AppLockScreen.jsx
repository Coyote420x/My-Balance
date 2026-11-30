import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { verifyBiometricLock } from '../lib/appLock'
import { vibrateSoft } from '../lib/haptics'
import ScreenEdgeFlash from './ScreenEdgeFlash'

export default function AppLockScreen({ config, onUnlock, onSignOut }) {
  const [entered, setEntered] = useState('')
  const [error, setError] = useState('')
  const [checkingBio, setCheckingBio] = useState(false)
  const [flashEvent, setFlashEvent] = useState(null)
  const dotsWrapRef = useRef(null)

  const handleBiometric = async () => {
    if (!config.biometricEnabled || !config.credentialId || checkingBio) return
    setCheckingBio(true)
    setError('')
    try {
      const ok = await verifyBiometricLock(config.credentialId)
      if (ok) {
        vibrateSoft(12)
        onUnlock()
      }
    } catch {
      setError('No se pudo verificar la huella. Intenta nuevamente o usa tu clave.')
    }
    setCheckingBio(false)
  }

  useEffect(() => {
    if (config.biometricEnabled && config.credentialId && !config.pinEnabled) {
      handleBiometric()
    }
  }, [])

  const pressDigit = (d) => {
    vibrateSoft(6)
    setError('')
    if (entered.length >= 4) return
    const next = entered + d
    setEntered(next)
    if (next.length === 4) {
      if (next === config.pin) {
        vibrateSoft(12)
        onUnlock()
      } else {
        vibrateSoft(25)
        setError('Clave incorrecta')
        setFlashEvent({ id: Date.now(), color: 'red' })
        if (dotsWrapRef.current) {
          gsap.fromTo(
            dotsWrapRef.current,
            { x: -12 },
            { x: 0, duration: 0.44, ease: 'elastic.out(1.2, 0.22)' }
          )
        }
        setTimeout(() => setEntered(''), 350)
      }
    }
  }

  return (
    <div className="auth-wrap">
      <ScreenEdgeFlash flashEvent={flashEvent} />
      <div className="auth-card" style={{ textAlign: 'center', maxWidth: 360 }}>
        <img src="/logo.png" alt="My Balance" className="auth-logo" />
        <h2 className="auth-title" style={{ fontSize: 19 }}>Acceso protegido</h2>
        <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
          {config.pinEnabled ? 'Ingresa tu clave de 4 dígitos' : 'Usa tu huella táctil para continuar'}
        </div>

        {config.pinEnabled && (
          <>
            <div ref={dotsWrapRef} style={{ display: 'flex', justifyContent: 'center', gap: 14, margin: '20px 0 10px' }}>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    border: '2px solid var(--primary)',
                    background: i < entered.length ? 'var(--primary)' : 'transparent',
                    transition: 'background 0.12s ease',
                  }}
                />
              ))}
            </div>

            {error && (
              <div style={{ color: 'var(--danger-text)', fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                {error}
              </div>
            )}

            <div className="pin-keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button key={d} type="button" className="pin-key" onClick={() => pressDigit(d)}>
                  {d}
                </button>
              ))}
              {config.biometricEnabled ? (
                <button
                  type="button"
                  className="pin-key"
                  onClick={handleBiometric}
                  aria-label="Usar huella táctil"
                  title="Usar huella táctil"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
                    <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
                    <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
                    <path d="M2 12a10 10 0 0 1 18-6" />
                    <path d="M2 16h.01" />
                    <path d="M21.8 16c.2-2 .131-5.354 0-6" />
                    <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
                    <path d="M8.65 22c.21-.66.45-1.32.57-2" />
                    <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
                  </svg>
                </button>
              ) : (
                <div />
              )}
              <button type="button" className="pin-key" onClick={() => pressDigit('0')}>
                0
              </button>
              <button
                type="button"
                className="pin-key"
                onClick={() => setEntered((prev) => prev.slice(0, -1))}
                aria-label="Borrar"
              >
                ⌫
              </button>
            </div>
          </>
        )}

        {!config.pinEnabled && config.biometricEnabled && (
          <div style={{ margin: '22px 0 10px' }}>
            {error && (
              <div style={{ color: 'var(--danger-text)', fontSize: 12, fontWeight: 700, marginBottom: 10 }}>
                {error}
              </div>
            )}
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={handleBiometric}
              disabled={checkingBio}
            >
              {checkingBio ? 'Verificando huella...' : 'Desbloquear con huella táctil'}
            </button>
          </div>
        )}

        <button
          type="button"
          className="link-btn"
          style={{ marginTop: 14, color: 'var(--muted)' }}
          onClick={onSignOut}
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
