import { useEffect, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'
import Carousel from './Carousel'
import Counter from './Counter'
import PixelCard from './PixelCard'
import ReflectiveCard from './ReflectiveCard'
import SpecularButton from './SpecularButton'

function CrownIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  )
}

export default function PlansModal({
  plan = 'basic',
  planExpiresAt = null,
  onActivatePro,
  onCancelPro,
  onClose,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [showCompare, setShowCompare] = useState(false)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(max-width: 639px)')
    const onChange = (e) => setIsMobile(e.matches)
    setIsMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const expMs = planExpiresAt ? new Date(planExpiresAt).getTime() : 0
  const remainingMs = Math.max(0, expMs - nowMs)
  const isPro = plan === 'pro' && remainingMs > 0
  const daysLeft = isPro ? Math.floor(remainingMs / 86400000) : 0
  const hoursLeft = isPro ? Math.floor((remainingMs % 86400000) / 3600000) : 0
  const minsLeft = isPro ? Math.floor((remainingMs % 3600000) / 60000) : 0
  const secsLeft = isPro ? Math.floor((remainingMs % 60000) / 1000) : 0

  useEffect(() => {
    const intervalMs = isPro && !showCompare ? 1000 : 60000
    const id = setInterval(() => setNowMs(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [isPro, showCompare])

  const isDarkTheme = (() => {
    try {
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()
      return bg.startsWith('#0') || bg.startsWith('#1') || bg.startsWith('#2')
    } catch {
      return false
    }
  })()

  const cardTheme = isDarkTheme ? 'dark' : 'light'
  const titleInk = isDarkTheme ? '#f8fafc' : '#101820'
  const subInk = isDarkTheme ? '#94a3b8' : '#64748b'

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        style={{
          maxWidth: isPro && !showCompare ? 430 : 640,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: isPro && !showCompare ? 0 : undefined,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {isPro && !showCompare ? (
          <ReflectiveCard
            theme={cardTheme}
            tint="#0EB57D"
            metalness={0.88}
            roughness={0.28}
            shine={1.15}
            glare={0.62}
            tiltStrength={6}
            radius={18}
          >
            {/* Encabezado premium Pro en verde #0EB57D */}
            <div
              style={{
                background: isDarkTheme
                  ? 'linear-gradient(135deg, rgba(6, 78, 59, 0.72) 0%, rgba(14, 181, 125, 0.42) 100%)'
                  : 'linear-gradient(135deg, rgba(6, 78, 59, 0.88) 0%, rgba(14, 181, 125, 0.82) 100%)',
                color: '#ffffff',
                padding: '20px 20px 18px',
                position: 'relative',
                borderBottom: '1px solid rgba(14, 181, 125, 0.35)',
              }}
            >
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: 'rgba(255, 255, 255, 0.16)',
                      border: '1px solid rgba(255, 255, 255, 0.32)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                    }}
                  >
                    <CrownIcon size={24} />
                  </div>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.09em', opacity: 0.86, textTransform: 'uppercase' }}>
                      Membresía Activa
                    </div>
                    <h2 style={{ margin: '2px 0 0', fontSize: 22, fontWeight: 800, color: '#ffffff' }}>
                      Tu plan actual: Pro
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => suctionClose(e, onClose)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.24)',
                    background: 'rgba(255,255,255,0.12)',
                    color: '#ffffff',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ padding: '20px 20px 18px', textAlign: 'center' }}>
              <div
                style={{
                  padding: '20px 16px',
                  borderRadius: 18,
                  background: isDarkTheme ? 'rgba(13, 25, 21, 0.52)' : 'rgba(255, 255, 255, 0.64)',
                  border: '1px solid rgba(14, 181, 125, 0.35)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', color: '#0EB57D', marginBottom: 14 }}>
                  TIEMPO RESTANTE DE TU PLAN PRO
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, flexWrap: 'nowrap' }}>
                  {[
                    { val: daysLeft, label: 'Días' },
                    { val: hoursLeft, label: 'Horas' },
                    { val: minsLeft, label: 'Min' },
                    { val: secsLeft, label: 'Seg' },
                  ].map((unit, idx) => (
                    <div key={unit.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {idx > 0 && (
                        <span style={{ fontSize: 18, fontWeight: 800, color: '#0EB57D', marginTop: -18 }}>:</span>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                        <Counter
                          value={unit.val}
                          fontSize="clamp(20px, 5.2vw, 28px)"
                          fontWeight={800}
                          textColor="#0EB57D"
                          minDigits={2}
                          fade={0.25}
                          gap={3}
                          padding={5}
                          digitStyle={{
                            background: 'var(--card)',
                            border: '1px solid rgba(14, 181, 125, 0.34)',
                            borderRadius: 9,
                            minWidth: 26,
                            boxShadow: '0 4px 12px rgba(14, 181, 125, 0.1)',
                          }}
                        />
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: subInk }}>{unit.label}</span>
                      </div>
                    </div>
                  ))}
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
          </ReflectiveCard>
        ) : (
          <>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <div>
                <h3 className="card-title">Planes My Balance</h3>
                <div className="card-sub">Elige el plan ideal para tu negocio</div>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={(e) => suctionClose(e, onClose)}>
                ✕
              </button>
            </div>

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

            {(() => {
              const basicFeatures = [
                'Modos Creo desde 0 y Compro y vendo',
                'Pedidos, inventario, descuentos y Vista Lista',
                'Inversión, Mano de obra, Ganancias y Comprobantes',
                'Cotización rápida, PIN/Huella y 13 Temas Básicos',
                'Uso offline, 400 KB nube y copia local (.json)',
              ]

              const proFeatures = [
                'Catálogo Digital con fotos, PDF y QR 3D',
                'Exportar Balance en Imagen HD y Excel (.csv)',
                'Gráfica ampliada y rankings completos',
                'Temas Premium, Custom y foto de perfil propia',
                'Al por mayor, Vista Gantt, prioridad y notas diarias',
              ]

              const basicPlanCard = (
                <div
                  key="basic"
                  style={{
                    borderRadius: 20,
                    border: isDarkTheme
                      ? '1px solid rgba(255, 255, 255, 0.12)'
                      : '1px solid rgba(15, 23, 42, 0.1)',
                    background: isDarkTheme
                      ? 'linear-gradient(165deg, rgba(30, 36, 52, 0.96) 0%, rgba(19, 24, 36, 0.98) 100%)'
                      : 'linear-gradient(165deg, #ffffff 0%, #f3f6fb 100%)',
                    boxShadow: isDarkTheme
                      ? '0 14px 32px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
                      : '0 12px 28px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
                    padding: isMobile ? 16 : 20,
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: isMobile ? '100%' : 320,
                    height: isMobile ? '100%' : undefined,
                    boxSizing: 'border-box',
                    touchAction: 'pan-y',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      className="badge"
                      style={{
                        background: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(15, 23, 42, 0.06)',
                        color: titleInk,
                        border: isDarkTheme ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.08)',
                        padding: '4px 10px',
                        fontWeight: 700,
                      }}
                    >
                      Gratis
                    </span>
                    {!isPro && (
                      <span
                        className="badge badge-success"
                        style={{ padding: '4px 10px', fontWeight: 700 }}
                      >
                        Activo
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 23, fontWeight: 800, marginTop: 12, color: titleInk, letterSpacing: '-0.4px' }}>
                    Básico
                  </div>
                  <div style={{ fontSize: 12, marginTop: 3, color: subInk, lineHeight: 1.4 }}>
                    Todo lo necesario para llevar tu negocio día a día
                  </div>

                  <div
                    style={{
                      height: 1,
                      background: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)',
                      margin: '12px 0',
                    }}
                  />

                  <ul style={{ margin: '0 0 14px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                    {basicFeatures.map((item) => (
                      <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 11.8, lineHeight: 1.4, color: titleInk }}>
                        <span
                          style={{
                            width: 17,
                            height: 17,
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            marginTop: 1,
                            fontSize: 10,
                            fontWeight: 800,
                            background: isDarkTheme ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.07)',
                            color: subInk,
                          }}
                        >
                          ✓
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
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
              )

              const proPlanCard = (
                <PixelCard
                  key="pro"
                  colors={isDarkTheme ? ['#a7f3d0', '#34d399', '#0EB57D'] : ['#10b981', '#0EB57D', '#059669']}
                  glowColor="#0EB57D"
                  gap={9}
                  speed={24}
                  pixelSize={2}
                  opacity={isDarkTheme ? 0.68 : 0.48}
                  trigger="always"
                  theme={cardTheme}
                  radius={20}
                  style={
                    isMobile
                      ? { height: '100%', minHeight: '100%', touchAction: 'pan-y' }
                      : { minHeight: 320, touchAction: 'pan-y' }
                  }
                >
                  <div
                    style={{
                      padding: isMobile ? 16 : 20,
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%',
                      width: '100%',
                      boxSizing: 'border-box',
                      color: '#0EB57D',
                      background: isDarkTheme
                        ? 'linear-gradient(165deg, rgba(14, 181, 125, 0.14) 0%, rgba(10, 26, 21, 0.45) 100%)'
                        : 'linear-gradient(165deg, rgba(14, 181, 125, 0.11) 0%, rgba(255, 255, 255, 0.72) 100%)',
                      touchAction: 'pan-y',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        className="badge"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 10px',
                          fontWeight: 800,
                          background: 'rgba(14, 181, 125, 0.18)',
                          color: '#0EB57D',
                          border: '1px solid rgba(14, 181, 125, 0.42)',
                        }}
                      >
                        <CrownIcon size={12} />
                        <span>Pro</span>
                      </span>
                      <span
                        className="badge"
                        style={{
                          padding: '4px 10px',
                          fontWeight: 700,
                          background: isPro ? '#0EB57D' : 'rgba(14, 181, 125, 0.15)',
                          color: isPro ? '#ffffff' : '#0EB57D',
                          border: '1px solid rgba(14, 181, 125, 0.35)',
                        }}
                      >
                        {isPro ? 'Activo' : 'Recomendado'}
                      </span>
                    </div>

                    <div style={{ fontSize: 23, fontWeight: 800, marginTop: 12, color: '#0EB57D', letterSpacing: '-0.4px' }}>
                      Pro 30 días
                    </div>
                    <div style={{ fontSize: 12, marginTop: 3, color: subInk, lineHeight: 1.4 }}>
                      Desbloquea herramientas para vender más y lucir profesional
                    </div>

                    <div
                      style={{
                        height: 1,
                        background: 'rgba(14, 181, 125, 0.25)',
                        margin: '12px 0',
                      }}
                    />

                    <ul style={{ margin: '0 0 14px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                      {proFeatures.map((item) => (
                        <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 11.8, lineHeight: 1.4, color: titleInk }}>
                          <span
                            style={{
                              width: 17,
                              height: 17,
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: 1,
                              fontSize: 10,
                              fontWeight: 800,
                              background: 'rgba(14, 181, 125, 0.18)',
                              color: '#0EB57D',
                              border: '1px solid rgba(14, 181, 125, 0.35)',
                            }}
                          >
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {isPro ? (
                      <button type="button" className="btn btn-outline" style={{ width: '100%' }} disabled>
                        Tu plan actual
                      </button>
                    ) : (
                      <SpecularButton
                        radius={12}
                        tint="#0EB57D"
                        tintOpacity={0.94}
                        lineColor="#a7f3d0"
                        baseColor="#059669"
                        textColor="#ffffff"
                        autoAnimate
                        followMouse
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          fontSize: 13.5,
                          fontWeight: 800,
                          boxShadow: '0 8px 20px rgba(14, 181, 125, 0.3)',
                        }}
                        onClick={() => {
                          vibrateSoft(14)
                          onActivatePro?.()
                          setShowCompare(false)
                        }}
                      >
                        Activar Pro (30 días)
                      </SpecularButton>
                    )}
                  </div>
                </PixelCard>
              )

              if (isMobile) {
                return (
                  <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
                    <Carousel
                      items={[basicPlanCard, proPlanCard]}
                      baseWidth={370}
                      aspectRatio={0.73}
                      peek={12}
                      gap={12}
                      radius={20}
                      frame={false}
                      effect="tilt"
                      indicator="dots"
                      arrows
                      theme={cardTheme}
                      initialIndex={isPro ? 1 : 0}
                    />
                  </div>
                )
              }

              return (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))',
                    gap: 14,
                  }}
                >
                  {basicPlanCard}
                  {proPlanCard}
                </div>
              )
            })()}
          </>
        )}
      </div>
    </div>
  )
}
