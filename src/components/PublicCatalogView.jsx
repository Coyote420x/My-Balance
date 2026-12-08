import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchPublicCatalog } from '../lib/catalog'
import { formatCOP } from '../lib/storage'
import CircularGallery from './CircularGallery'
import FlipCard from './FlipCard'

export default function PublicCatalogView({ slug }) {
  const [loading, setLoading] = useState(true)
  const [catalog, setCatalog] = useState(null)
  const [search, setSearch] = useState('')
  const [highlightedId, setHighlightedId] = useState(null)
  const cardRefs = useRef({})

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

  const accent = catalog?.theme_color || '#4f46e5'
  const allItems = useMemo(
    () => (Array.isArray(catalog?.items) ? catalog.items : []),
    [catalog]
  )

  const items = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allItems
    return allItems.filter(
      (it) =>
        String(it.name || '').toLowerCase().includes(q) ||
        String(it.desc || '').toLowerCase().includes(q)
    )
  }, [allItems, search])

  const galleryItems = useMemo(
    () =>
      allItems.map((it) => {
        const hasDiscount = it.discountEnabled && Number(it.discountPrice) > 0
        const finalPrice = hasDiscount ? Number(it.discountPrice) : Number(it.price)
        return {
          id: it.id,
          text: `${it.name} · ${formatCOP(finalPrice)}`,
          name: it.name,
          priceLabel: formatCOP(finalPrice),
          image: it.imageUrl || '',
        }
      }),
    [allItems]
  )

  const cleanPhone = String(catalog?.phone || '').replace(/\D/g, '')

  const handleGalleryClick = (it) => {
    if (!it?.id) return
    setHighlightedId(it.id)
    const el = cardRefs.current[it.id]
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    setTimeout(() => setHighlightedId((cur) => (cur === it.id ? null : cur)), 1800)
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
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
          background: '#f8fafc',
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
        paddingBottom: 48,
      }}
    >
      <header
        style={{
          background: `linear-gradient(135deg, ${accent}, #0f172a)`,
          color: '#ffffff',
          padding: '28px 18px 24px',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.85, textTransform: 'uppercase' }}>
            Catálogo Oficial
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 800 }}>
            {catalog.company_name || 'Mi Negocio'}
          </h1>
          <div style={{ fontSize: 13, opacity: 0.9, marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <span>{allItems.length} productos disponibles</span>
            {catalog.phone && <span>· Tel: {catalog.phone}</span>}
          </div>
        </div>
      </header>

      {galleryItems.length > 0 && (
        <section style={{ maxWidth: 880, margin: '8px auto 0', padding: '0 6px' }}>
          <CircularGallery
            items={galleryItems}
            accentColor={accent}
            textColor="#0f172a"
            height={275}
            bend={2.4}
            onItemClick={handleGalleryClick}
          />
        </section>
      )}

      <main style={{ maxWidth: 820, margin: '8px auto 0', padding: '0 14px' }}>
        {allItems.length > 4 && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: 12,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: 14,
              marginBottom: 16,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        )}

        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b', fontSize: 14 }}>
            No hay productos para mostrar en este momento.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
              gap: 16,
            }}
          >
            {items.map((item) => {
              const hasDiscount = item.discountEnabled && Number(item.discountPrice) > 0
              const finalPrice = hasDiscount ? Number(item.discountPrice) : Number(item.price)
              const waText = encodeURIComponent(
                `Hola ${catalog.company_name}, me interesa el producto "${item.name}" (${formatCOP(finalPrice)}).`
              )
              const isHighlighted = highlightedId === item.id

              const frontFace = (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div
                    style={{
                      width: '100%',
                      height: 168,
                      background: '#eef2ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      position: 'relative',
                      flexShrink: 0,
                    }}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: 38, fontWeight: 800, color: accent }}>
                        {String(item.name || 'P').charAt(0).toUpperCase()}
                      </span>
                    )}
                    {hasDiscount && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 8,
                          background: '#ef4444',
                          color: '#ffffff',
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 999,
                        }}
                      >
                        OFERTA
                      </span>
                    )}
                  </div>

                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, lineHeight: 1.25 }}>
                      {item.name}
                    </h2>
                    <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                      {hasDiscount && (
                        <div style={{ fontSize: 11, color: '#94a3b8', textDecoration: 'line-through' }}>
                          {formatCOP(item.price)}
                        </div>
                      )}
                      <div style={{ fontSize: 16, fontWeight: 800, color: accent }}>
                        {formatCOP(finalPrice)}
                        {item.unit ? (
                          <span style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}>
                            {' '}
                            / {item.unit}
                          </span>
                        ) : null}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 4 }}>
                        Toca para girar y ver detalles
                      </div>
                    </div>
                  </div>
                </div>
              )

              const backFace = (
                <div
                  style={{
                    height: '100%',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    background: `linear-gradient(160deg, #0f172a 0%, #1e1b4b 65%, ${accent} 100%)`,
                    color: '#ffffff',
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', opacity: 0.72, textTransform: 'uppercase' }}>
                    Detalle del producto
                  </div>
                  <h3 style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 800, lineHeight: 1.3 }}>
                    {item.name}
                  </h3>
                  <p style={{ margin: '8px 0 0', fontSize: 12.5, opacity: 0.88, lineHeight: 1.45, flex: 1, overflow: 'hidden' }}>
                    {item.desc || 'Producto disponible en nuestro catálogo oficial.'}
                  </p>

                  <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.16)' }}>
                    <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff' }}>
                      {formatCOP(finalPrice)}
                      {item.unit ? <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.8 }}> / {item.unit}</span> : null}
                    </div>
                    {cleanPhone && (
                      <a
                        href={`https://wa.me/${cleanPhone}?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          display: 'block',
                          marginTop: 8,
                          textAlign: 'center',
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: '#10b981',
                          color: '#ffffff',
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        Pedir por WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              )

              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[item.id] = el
                  }}
                  style={{
                    borderRadius: 18,
                    outline: isHighlighted ? `3px solid ${accent}` : 'none',
                    outlineOffset: 4,
                    transition: 'outline 0.25s ease',
                  }}
                >
                  <FlipCard front={frontFace} back={backFace} height={292} radius={16} />
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
