import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'

export default function BusinessModeModal({ onSelect }) {
  const cardRef = useRef(null)

  useGSAP(
    () => {
      if (!cardRef.current) return
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 24, scale: 0.94, force3D: true },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'power3.out', force3D: true, clearProps: 'transform' }
      )
    },
    { scope: cardRef }
  )

  const handleChoose = (e, mode) => {
    vibrateSoft(12)
    suctionClose(e, () => onSelect(mode))
  }

  return (
    <div className="modal-backdrop">
      <div
        ref={cardRef}
        className="receipt-card"
        style={{ maxWidth: 460 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ textAlign: 'center', marginBottom: 14 }}>
          <span className="badge badge-primary" style={{ marginBottom: 8 }}>
            CONFIGURACIÓN INICIAL
          </span>
          <h3 className="card-title" style={{ fontSize: 18, margin: '4px 0' }}>
            ¿Qué tipo de emprendimiento tienes?
          </h3>
          <div className="card-sub">
            Adaptaremos el inventario, los pedidos y el tutorial a tu forma de trabajar
          </div>
        </div>

        <div className="grid-2" style={{ gap: 10 }}>
          <button
            type="button"
            className="color-row kpi-card clickable"
            style={{
              marginBottom: 0,
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              padding: 14,
              cursor: 'pointer',
              color: 'var(--text)',
              background: 'var(--surface-sub)',
              border: '1px solid var(--border)',
            }}
            onClick={(e) => handleChoose(e, 'create')}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
              </svg>
            </div>
            <div>
              <strong style={{ fontSize: 14, display: 'block', color: 'var(--text)' }}>Creo desde 0</strong>
              <span className="muted" style={{ fontSize: 11.5, lineHeight: 1.4, display: 'block', marginTop: 3 }}>
                Fabricación o servicios con insumos, recetas y producción.
              </span>
            </div>
          </button>

          <button
            type="button"
            className="color-row kpi-card clickable"
            style={{
              marginBottom: 0,
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              padding: 14,
              cursor: 'pointer',
              color: 'var(--text)',
              background: 'var(--surface-sub)',
              border: '1px solid var(--border)',
            }}
            onClick={(e) => handleChoose(e, 'resell')}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'var(--success-soft)',
                color: 'var(--success-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <div>
              <strong style={{ fontSize: 14, display: 'block', color: 'var(--text)' }}>Compro y vendo</strong>
              <span className="muted" style={{ fontSize: 11.5, lineHeight: 1.4, display: 'block', marginTop: 3 }}>
                Reventa de productos listos con control directo de unidades.
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
