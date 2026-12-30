import { useEffect, useState } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'
import Carousel from './Carousel'
import Counter from './Counter'
import PixelCard from './PixelCard'
import ReflectiveCard from './ReflectiveCard'
import SlideCommit from './SlideCommit'
import SpecularButton from './SpecularButton'

function CrownIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  )
}

export default function PlansModal({
  plan = 'none',
  planExpiresAt = null,
  onActivateTrial,
  onActivatePro,
  onCancelPro,
  onClose,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [showCompare, setShowCompare] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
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
  const isTrial = plan === 'trial' && remainingMs > 0
  const hasActivePlan = isPro || isTrial
  const daysLeft = hasActivePlan ? Math.floor(remainingMs / 86400000) : 0
  const hoursLeft = hasActivePlan ? Math.floor((remainingMs % 86400000) / 3600000) : 0
  const minsLeft = hasActivePlan ? Math.floor((remainingMs % 3600000) / 60000) : 0
  const secsLeft = hasActivePlan ? Math.floor((remainingMs % 60000) / 1000) : 0

  useEffect(() => {
    const intervalMs = hasActivePlan && !showCompare ? 1000 : 60000
    const id = setInterval(() => setNowMs(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [hasActivePlan, showCompare])

  const themeVars = (() => {
    try {
      const cs = getComputedStyle(document.documentElement)
      const bg = cs.getPropertyValue('--bg').trim() || '#f4f9f6'
      const primary = cs.getPropertyValue('--primary').trim() || '#15b881'
      const primaryHover = cs.getPropertyValue('--primary-hover').trim() || primary
      const primaryRgb = cs.getPropertyValue('--primary-rgb').trim() || '21, 184, 129'
      const primaryGradient = cs.getPropertyValue('--primary-gradient').trim() || primary
      const sidebar = cs.getPropertyValue('--sidebar').trim() || '#122a22'
      const card = cs.getPropertyValue('--card').trim() || '#ffffff'
      const surfaceSub = cs.getPropertyValue('--surface-sub').trim() || '#f3f4f6'
      const text = cs.getPropertyValue('--text').trim() || '#13261f'
      const muted = cs.getPropertyValue('--muted').trim() || '#64748b'
      const border = cs.getPropertyValue('--border').trim() || '#d6e9de'
      const bgClean = bg.replace('#', '').trim()
      let isDark = false
      if (/^[0-9a-fA-F]{6}$/.test(bgClean)) {
        const r = parseInt(bgClean.slice(0, 2), 16)
        const g = parseInt(bgClean.slice(2, 4), 16)
        const b = parseInt(bgClean.slice(4, 6), 16)
        isDark = (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5
      } else {
        isDark = bg.toLowerCase().startsWith('#0') || bg.toLowerCase().startsWith('#1') || bg.toLowerCase().startsWith('#2')
      }
      const isPremGrad = primaryGradient.includes('gradient')
      const headerBg = isPremGrad
        ? primaryGradient
        : `linear-gradient(135deg, ${sidebar} 0%, ${primary} 100%)`
      const lightTint = `rgba(${primaryRgb}, 0.42)`
      return {
        isDark,
        primary,
        primaryHover,
        primaryRgb,
        headerBg,
        sidebar,
        lightTint,
        card,
        surfaceSub,
        text,
        muted,
        border,
      }
    } catch {
      return {
        isDark: false,
        primary: '#15b881',
        primaryHover: '#10996b',
        primaryRgb: '21, 184, 129',
        headerBg: 'linear-gradient(135deg, #122a22 0%, #15b881 100%)',
        sidebar: '#122a22',
        lightTint: 'rgba(21, 184, 129, 0.42)',
        card: '#ffffff',
        surfaceSub: '#eaf4ee',
        text: '#13261f',
        muted: '#557166',
        border: '#d6e9de',
      }
    }
  })()

  const isDarkTheme = themeVars.isDark
  const primary = themeVars.primary
  const primaryHover = themeVars.primaryHover
  const pRgb = themeVars.primaryRgb
  const cardTheme = isDarkTheme ? 'dark' : 'light'
  const titleInk = themeVars.text
  const subInk = themeVars.muted

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        style={{
          maxWidth: hasActivePlan && !showCompare ? 430 : isPro && showCompare ? 440 : 640,
          maxHeight: '90vh',
          overflowY: hasActivePlan && !showCompare ? 'visible' : 'auto',
          padding: hasActivePlan && !showCompare ? 0 : undefined,
          background: hasActivePlan && !showCompare ? 'transparent' : undefined,
          border: hasActivePlan && !showCompare ? 'none' : undefined,
          boxShadow: hasActivePlan && !showCompare ? 'none' : undefined,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {hasActivePlan && !showCompare ? (
          <ReflectiveCard
            theme={cardTheme}
            tint={primary}
            metalness={0.88}
            roughness={0.28}
            shine={1.15}
            glare={0.62}
            tiltStrength={6}
            radius={18}
          >
            {/* Encabezado premium Pro adaptado al tema activo */}
            <div
              style={{
                background: themeVars.headerBg,
                color: '#ffffff',
                padding: '20px 20px 18px',
                position: 'relative',
                borderBottom: `1px solid rgba(${pRgb}, 0.35)`,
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
                      {isPro ? 'Membresía Activa' : 'Prueba Gratuita Activa'}
                    </div>
                    <h2 style={{ margin: '2px 0 0', fontSize: 22, fontWeight: 800, color: '#ffffff' }}>
                      {isPro ? 'Tu plan actual: Pro' : 'Tu plan actual: Prueba 15 días'}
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

            <div style={{ padding: '20px 20px 18px', textAlign: 'center', background: '#ffffff' }}>
              <div
                style={{
                  padding: '20px 16px',
                  borderRadius: 18,
                  background: '#ffffff',
                  border: `1px solid rgba(${pRgb}, 0.35)`,
                  boxShadow: 'none',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', color: primary, marginBottom: 14 }}>
                  {isPro ? 'TIEMPO RESTANTE DE TU PLAN PRO' : 'TIEMPO RESTANTE DE TU PRUEBA GRATUITA'}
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
                        <span style={{ fontSize: 18, fontWeight: 800, color: primary, marginTop: -18 }}>:</span>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                        <Counter
                          value={unit.val}
                          fontSize="clamp(20px, 5.2vw, 28px)"
                          fontWeight={800}
                          textColor={primary}
                          minDigits={2}
                          fade={0.25}
                          gap={3}
                          padding={5}
                          digitStyle={{
                            background: '#ffffff',
                            border: `1px solid rgba(${pRgb}, 0.34)`,
                            borderRadius: 9,
                            minWidth: 26,
                            boxShadow: 'none',
                          }}
                        />
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b' }}>{unit.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-outline"
                style={{
                  width: '100%',
                  marginTop: 16,
                  background: '#ffffff',
                  color: '#111827',
                  borderColor: 'rgba(15, 23, 42, 0.16)',
                }}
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

            {hasActivePlan && showCompare && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginBottom: 12 }}
                onClick={() => setShowCompare(false)}
              >
                {isPro ? '← Volver a mi Plan Pro' : '← Volver a mi Prueba gratuita'}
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
                'Incluye todo lo de la prueba gratuita',
                'Catálogo Digital con fotos, PDF y QR 3D',
                'Exportar Balance en Imagen HD y Excel (.csv)',
                'Gráfica ampliada y rankings completos',
                'Temas Premium, Custom y foto de perfil propia',
                'Al por mayor, Vista Gantt, prioridad y notas diarias',
              ]

              const cancelLinkStyle = {
                width: '100%',
                marginTop: 2,
                background: 'none',
                border: 'none',
                padding: '2px 0',
                fontSize: 11.5,
                fontWeight: 600,
                color: subInk,
                cursor: 'pointer',
                textAlign: 'center',
              }

              const trialPlanCard = (
                <div
                  key="trial"
                  style={{
                    borderRadius: 20,
                    border: isTrial
                      ? `1.5px solid ${primary}`
                      : isDarkTheme
                      ? '1px solid rgba(255, 255, 255, 0.12)'
                      : '1px solid rgba(15, 23, 42, 0.1)',
                    background: isDarkTheme
                      ? 'linear-gradient(165deg, rgba(30, 36, 52, 0.96) 0%, rgba(19, 24, 36, 0.98) 100%)'
                      : 'linear-gradient(165deg, #ffffff 0%, #f3f6fb 100%)',
                    boxShadow: 'none',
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
                      15 días
                    </span>
                    {isTrial && (
                      <span
                        className="badge badge-success"
                        style={{ padding: '4px 10px', fontWeight: 700 }}
                      >
                        Activo
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 23, fontWeight: 800, marginTop: 12, color: titleInk, letterSpacing: '-0.4px' }}>
                    Prueba gratuita
                  </div>
                  <div style={{ fontSize: 12, marginTop: 3, color: subInk, lineHeight: 1.4 }}>
                    Todo lo necesario para llevar tu negocio día a día durante 15 días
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

                  {isTrial ? (
                    <>
                      <button type="button" className="btn btn-outline" style={{ width: '100%' }} disabled>
                        Tu plan actual
                      </button>
                      <button
                        type="button"
                        style={cancelLinkStyle}
                        onClick={() => {
                          vibrateSoft(8)
                          setShowCancelConfirm(true)
                        }}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ width: '100%' }}
                      onClick={() => {
                        vibrateSoft(10)
                        onActivateTrial?.()
                        setShowCompare(false)
                      }}
                    >
                      Activar prueba (15 días)
                    </button>
                  )}
                </div>
              )

              const proPlanCard = (
                <PixelCard
                  key="pro"
                  colors={isDarkTheme ? ['#f8fafc', primary, primaryHover] : [primary, primary, primaryHover]}
                  glowColor={primary}
                  gap={9}
                  speed={24}
                  pixelSize={2}
                  opacity={isDarkTheme ? 0.56 : 0.4}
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
                      color: primary,
                      background: isDarkTheme
                        ? `linear-gradient(165deg, rgba(${pRgb}, 0.16) 0%, rgba(15, 23, 42, 0.48) 100%)`
                        : `linear-gradient(165deg, rgba(${pRgb}, 0.11) 0%, rgba(255, 255, 255, 0.78) 100%)`,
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
                          background: `rgba(${pRgb}, 0.18)`,
                          color: primary,
                          border: `1px solid rgba(${pRgb}, 0.42)`,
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
                          background: isPro ? primary : `rgba(${pRgb}, 0.15)`,
                          color: isPro ? '#ffffff' : primary,
                          border: `1px solid rgba(${pRgb}, 0.35)`,
                        }}
                      >
                        {isPro ? 'Activo' : 'Recomendado'}
                      </span>
                    </div>

                    <div style={{ fontSize: 23, fontWeight: 800, marginTop: 12, color: primary, letterSpacing: '-0.4px' }}>
                      Pro 30 días
                    </div>
                    <div style={{ fontSize: 12, marginTop: 3, color: subInk, lineHeight: 1.4 }}>
                      Desbloquea herramientas para vender más y lucir profesional
                    </div>

                    <div
                      style={{
                        height: 1,
                        background: `rgba(${pRgb}, 0.25)`,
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
                              background: `rgba(${pRgb}, 0.18)`,
                              color: primary,
                              border: `1px solid rgba(${pRgb}, 0.35)`,
                            }}
                          >
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {isPro ? (
                      <>
                        <button type="button" className="btn btn-outline" style={{ width: '100%' }} disabled>
                          Tu plan actual
                        </button>
                        <button
                          type="button"
                          style={cancelLinkStyle}
                          onClick={() => {
                            vibrateSoft(8)
                            setShowCancelConfirm(true)
                          }}
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <SpecularButton
                        radius={12}
                        tint={primary}
                        tintOpacity={0.94}
                        lineColor="#ffffff"
                        baseColor={primaryHover}
                        textColor="#ffffff"
                        autoAnimate
                        followMouse
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          fontSize: 13.5,
                          fontWeight: 800,
                          boxShadow: 'none',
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

              const cardsToRender = isPro ? [proPlanCard] : [trialPlanCard, proPlanCard]

              if (isMobile && cardsToRender.length > 1) {
                return (
                  <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
                    <Carousel
                      items={cardsToRender}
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
                      initialIndex={0}
                    />
                  </div>
                )
              }

              return (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: cardsToRender.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(235px, 1fr))',
                    gap: 14,
                  }}
                >
                  {cardsToRender}
                </div>
              )
            })()}
          </>
        )}
      </div>

      {showCancelConfirm && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1200 }}
          onClick={() => setShowCancelConfirm(false)}
        >
          <div
            className="receipt-card"
            style={{ maxWidth: 380, textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="card-title" style={{ marginBottom: 8 }}>
              {isPro ? '¿Cancelar tu Plan Pro?' : '¿Cancelar tu prueba gratuita?'}
            </h3>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, margin: '0 0 18px' }}>
              {isPro
                ? 'Si cancelas, el conteo de días se detendrá inmediatamente, perderás el acceso a las funciones Pro y volverás a ver disponible la Prueba gratuita de 15 días.'
                : 'Si cancelas, el conteo de días de tu prueba gratuita se detendrá inmediatamente y dejarás de tener el plan activo. Podrás volver a activarla más adelante.'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <SlideCommit
                label="Desliza para cancelar"
                doneLabel="Plan cancelado"
                errorLabel="No se pudo cancelar"
                trackColor={isDarkTheme ? themeVars.border : themeVars.surfaceSub}
                handleColor={primary}
                successColor={primary}
                dangerColor="#ef4444"
                width={296}
                height={54}
                radius={27}
                holdMs={900}
                onConfirm={() => new Promise((resolve) => setTimeout(resolve, 350))}
                onDone={() => {
                  vibrateSoft(14)
                  setTimeout(() => {
                    setShowCancelConfirm(false)
                    setShowCompare(false)
                    onCancelPro?.()
                  }, 500)
                }}
              />
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '4px 0',
                  marginTop: 2,
                  fontSize: 12,
                  fontWeight: 600,
                  color: subInk,
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
                onClick={() => setShowCancelConfirm(false)}
              >
                Volver
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
