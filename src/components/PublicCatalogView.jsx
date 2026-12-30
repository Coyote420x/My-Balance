import { useEffect, useMemo, useState } from 'react'
import { fetchPublicCatalog } from '../lib/catalog'
import { sanitizeHexColor, sanitizeImageUrl } from '../lib/security'
import { formatCOP } from '../lib/storage'
import CircularGallery from './CircularGallery'

export default function PublicCatalogView({ slug }) {
  const [loading, setLoading] = useState(true)
  const [catalog, setCatalog] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchPublicCatalog(slug)
      .then((data) => {
        if (!active) return
        setCatalog(data)
        setLoading(false)
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const accent = sanitizeHexColor(catalog?.theme_color, '#15b881')
  const allItems = useMemo(
    () => (Array.isArray(catalog?.items) ? catalog.items : []),
    [catalog]
  )
  const displayItems = useMemo(() => {
    if (allItems.length > 0) return allItems
    return [
      {
        id: '__demo_1__',
        isDemo: true,
        name: 'Nombre del producto 1',
        desc: 'Aquí aparecerá la descripción de tu producto.',
        price: 45000,
        unit: 'unidad',
      },
      {
        id: '__demo_2__',
        isDemo: true,
        name: 'Nombre del producto 2',
        desc: 'Aquí aparecerá la descripción de tu producto.',
        price: 60000,
        unit: 'unidad',
      },
      {
        id: '__demo_3__',
        isDemo: true,
        name: 'Nombre del producto 3',
        desc: 'Aquí aparecerá la descripción de tu producto.',
        price: 35000,
        unit: 'unidad',
      },
    ]
  }, [allItems])

  const isDemoMode = allItems.length === 0
  const cleanPhone = String(catalog?.phone || '').replace(/\D/g, '')

  const galleryItems = useMemo(
    () =>
      displayItems.map((item) => {
        const safeImageUrl = sanitizeImageUrl(item.imageUrl)
        const hasDiscount = item.discountEnabled && Number(item.discountPrice) > 0
        const finalPrice = hasDiscount ? Number(item.discountPrice) : Number(item.price)
        const waText = encodeURIComponent(
          `Hola ${catalog?.company_name || ''}, me interesa el producto "${item.name}" (${formatCOP(finalPrice)}).`
        )

        // Frente: únicamente la imagen (o ícono genérico de producto si es vista previa vacía)
        const frontFace = (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: safeImageUrl ? '#0f172a' : `linear-gradient(155deg, #0f172a 0%, #1e1b4b 55%, ${accent} 100%)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {safeImageUrl ? (
              <img
                src={safeImageUrl}
                alt={item.name}
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
              />
            ) : item.isDemo ? (
              <>
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.88)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span style={{ marginTop: 10, fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.75)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  Producto
                </span>
              </>
            ) : (
              <span style={{ fontSize: 64, fontWeight: 800, color: '#ffffff', opacity: 0.9 }}>
                {String(item.name || 'P').charAt(0).toUpperCase()}
              </span>
            )}
            {hasDiscount && (
              <span
                style={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: 999,
                  boxShadow: 'none',
                }}
              >
                OFERTA
              </span>
            )}
          </div>
        )

        // Dorso: nombre, descripción, precio y botón de WhatsApp
        const backFace = (
          <div
            style={{
              height: '100%',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              background: `linear-gradient(160deg, #0f172a 0%, #1e1b4b 62%, ${accent} 100%)`,
              color: '#ffffff',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.72, textTransform: 'uppercase' }}>
              {item.isDemo ? 'Ejemplo · Producto' : 'Producto'}
            </div>
            <h2 style={{ margin: '6px 0 0', fontSize: 18, fontWeight: 800, lineHeight: 1.25 }}>
              {item.name}
            </h2>
            <p style={{ margin: '10px 0 0', fontSize: 13, opacity: 0.88, lineHeight: 1.45, flex: 1, overflow: 'hidden' }}>
              {item.desc || 'Disponible en nuestro catálogo oficial.'}
            </p>

            <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.18)' }}>
              {hasDiscount && (
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', textDecoration: 'line-through' }}>
                  {formatCOP(item.price)}
                </div>
              )}
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ffffff' }}>
                {item.isDemo ? '$ Precio' : formatCOP(finalPrice)}
                {item.unit ? <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.8 }}> / {item.unit}</span> : null}
              </div>
              {item.isDemo ? (
                <div
                  style={{
                    marginTop: 10,
                    textAlign: 'center',
                    padding: '9px 12px',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.14)',
                    color: 'rgba(255,255,255,0.82)',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Botón de WhatsApp (ejemplo)
                </div>
              ) : (
                cleanPhone && (
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${waText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: 'block',
                      marginTop: 10,
                      textAlign: 'center',
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: '#10b981',
                      color: '#ffffff',
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    Pedir por WhatsApp
                  </a>
                )
              )}
            </div>
          </div>
        )

        return {
          id: item.id,
          front: frontFace,
          back: backFace,
        }
      }),
    [displayItems, accent, catalog?.company_name, cleanPhone]
  )

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f4f6fb',
          color: '#475569',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          padding: 24,
        }}
      >
        Cargando catálogo...
      </div>
    )
  }

  if (!catalog) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f4f6fb',
          color: '#0f172a',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 38, marginBottom: 10 }}>📦</div>
        <h2 style={{ margin: 0, fontSize: 20 }}>Catálogo no disponible</h2>
        <p style={{ color: '#64748b', fontSize: 14, maxWidth: 320, marginTop: 8 }}>
          Este enlace aún no tiene productos publicados o fue desactivado por el negocio.
        </p>
      </div>
    )
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: '#f4f6fb',
        color: '#0f172a',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        overflowX: 'hidden',
      }}
    >
      <header
        style={{
          background: `linear-gradient(135deg, ${accent}, #0f172a)`,
          color: '#ffffff',
          padding: '24px 18px 22px',
          boxShadow: 'none',
        }}
      >
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.85, textTransform: 'uppercase' }}>
            Catálogo Oficial
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 23, fontWeight: 800 }}>
            {catalog.company_name || 'Mi Negocio'}
          </h1>
          <div style={{ fontSize: 13, opacity: 0.9, marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <span>{allItems.length} productos</span>
            {catalog.phone && <span>· Tel: {catalog.phone}</span>}
          </div>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '12px 0 24px',
        }}
      >
        <CircularGallery items={galleryItems} bend={2.2} />
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 6, textAlign: 'center', padding: '0 16px' }}>
          {isDemoMode
            ? 'Vista previa de ejemplo · Toca una tarjeta para ver cómo se muestran nombre y precio'
            : 'Desliza para girar · Toca la tarjeta central para ver nombre y precio'}
        </div>
      </main>
    </div>
  )
}
