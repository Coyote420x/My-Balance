import { useEffect, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'
import Counter from './Counter'
import PixelCard from './PixelCard'

export default function PlansModal({
  plan = 'basic',
  planExpiresAt = null,
  onActivatePro,
  onCancelPro,
  onClose,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [showCompare, setShowCompare] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])

  const expMs = planExpiresAt ? new Date(planExpiresAt).getTime() : 0
  const remainingMs = Math.max(0, expMs - nowMs)
  const isPro = plan === 'pro' && remainingMs > 0
  const daysLeft = isPro ? Math.max(0, Math.ceil(remainingMs / 86400000)) : 0
  const hoursLeft = isPro ? Math.floor((remainingMs % 86400000) / 3600000) : 0

  const isDarkTheme = (() => {
    try {
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()
      return bg.startsWith('#0') || bg.startsWith('#1') || bg.startsWith('#2')
    } catch {
      return false
    }
  })()

  const cardTheme = isDarkTheme ? 'dark' : 'light'

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        style={{ maxWidth: isPro && !showCompare ? 420 : 620, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">{isPro && !showCompare ? 'Tu Suscripción' : 'Planes My Balance'}</h3>
            <div className="card-sub">
              {isPro && !showCompare ? 'Estado de tu membresía activa' : 'Elige el plan ideal para tu negocio'}
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={(e) => suctionClose(e, onClose)}>
            ✕
          </button>
        </div>

        {isPro && !showCompare ? (
          <div style={{ textAlign: 'center', padding: '12px 6px 6px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 72,
                height: 72,
                borderRadius: 22,
                background: 'linear-gradient(135deg, #fbbf24, #d97706)',
                color: '#ffffff',
                boxShadow: '0 14px 30px rgba(245, 158, 11, 0.35)',
                marginBottom: 12,
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
              </svg>
            </div>

            <div className="muted" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Tu plan actual
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: 26, fontWeight: 800, color: '#f59e0b' }}>
              Plan Pro
            </h2>

            <div
              style={{
                marginTop: 18,
                padding: '16px 14px',
                borderRadius: 16,
                background: 'var(--surface-sub)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="muted" style={{ fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
                TIEMPO RESTANTE DE TU PLAN (30 DÍAS)
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
                <Counter
                  value={daysLeft}
                  fontSize={44}
                  fontWeight={800}
                  textColor="var(--text)"
                  minDigits={2}
                />
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--muted)' }}>
                  {daysLeft === 1 ? 'día' : 'días'} {hoursLeft > 0 ? `· ${hoursLeft}h` : ''}
                </span>
              </div>
              <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>
                Al llegar a 0 días, tu cuenta volverá automáticamente al Plan Básico.
              </div>
            </div>

            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 16 }}
              onClick={() => {
                vibrateSoft(8)
                setShowCompare(true)
              }}
            >
              Ver los demás planes
            </button>
          </div>
        ) : (
          <>
            {isPro && showCompare && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginBottom: 12 }}
                onClick={() => setShowCompare(false)}
              >
                ← Volver a mi Plan Pro
              </button>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: 14,
              }}
            >
              <PixelCard variant="default" gap={9} speed={26} pixelSize={2} theme={cardTheme} radius={18}>
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', height: '100%', width: '100%', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-neutral">Gratis</span>
                    {!isPro && <span className="badge badge-success">Plan actual</span>}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 10 }}>Básico</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Todo lo esencial para organizar tu emprendimiento
                  </div>
                  <ul style={{ margin: '12px 0', paddingLeft: 18, fontSize: 12.5, lineHeight: 1.7, color: 'var(--text)', flex: 1 }}>
                    <li>Pedidos, inventario y cronograma</li>
                    <li>Cajas de Inversión, Mano de obra y Ganancias</li>
                    <li>Cotización rápida y comprobantes</li>
                    <li>Temas Claro/Oscuro y 400 KB nube</li>
                  </ul>
                  {isPro ? (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ width: '100%' }}
                      onClick={() => {
                        vibrateSoft(10)
                        onCancelPro?.()
                        setShowCompare(false)
                      }}
                    >
                      Cambiar a Básico
                    </button>
                  ) : (
                    <button type="button" className="btn btn-outline" style={{ width: '100%' }} disabled>
                      Tu plan actual
                    </button>
                  )}
                </div>
              </PixelCard>

              <PixelCard variant="yellow" gap={9} speed={26} pixelSize={2} theme={cardTheme} radius={18}>
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', height: '100%', width: '100%', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.18)', color: '#f59e0b' }}>
                      👑 Popular
                    </span>
                    {isPro && <span className="badge badge-success">Activo</span>}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 10, color: '#f59e0b' }}>
                    Pro 30 días
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    Potencia visual, catálogo digital y analítica avanzada
                  </div>
                  <ul style={{ margin: '12px 0', paddingLeft: 18, fontSize: 12.5, lineHeight: 1.7, color: 'var(--text)', flex: 1 }}>
                    <li>Temas Básicos, Premium y Custom</li>
                    <li>Catálogo digital con PDF, fotos y QR 3D</li>
                    <li>Exportar Balance (Imagen / Excel) y Al por mayor</li>
                    <li>Bloqueo PIN/Huella + Insignia 👑 Pro</li>
                  </ul>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
                    onClick={() => {
                      vibrateSoft(14)
                      onActivatePro?.()
                      setShowCompare(false)
                    }}
                  >
                    {isPro ? 'Renovar 30 días Pro' : 'Activar Pro (30 días)'}
                  </button>
                </div>
              </PixelCard>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
