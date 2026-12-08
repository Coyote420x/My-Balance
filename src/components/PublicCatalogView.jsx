import { useEffect, useMemo, useState } from 'react'
import { fetchPublicCatalog } from '../lib/catalog'
import { formatCOP } from '../lib/storage'

export default function PublicCatalogView({ slug }) {
  const [loading, setLoading] = useState(true)
  const [catalog, setCatalog] = useState(null)
  const [search, setSearch] = useState('')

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
  const items = useMemo(() => {
    const list = Array.isArray(catalog?.items) ? catalog.items : []
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (it) =>
        String(it.name || '').toLowerCase().includes(q) ||
        String(it.desc || '').toLowerCase().includes(q)
    )
  }, [catalog, search])

  const cleanPhone = String(catalog?.phone || '').replace(/\D/g, '')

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
        paddingBottom: 40,
      }}
    >
      <header
        style={{
          background: `linear-gradient(135deg, ${accent}, #0f172a)`,
          color: '#ffffff',
          padding: '28px 18px 24px',
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.85, textTransform: 'uppercase' }}>
            Catálogo Oficial
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 800 }}>
            {catalog.company_name || 'Mi Negocio'}
          </h1>
          <div style={{ fontSize: 13, opacity: 0.9, marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <span>{(catalog.items || []).length} productos disponibles</span>
            {catalog.phone && <span>· Tel: {catalog.phone}</span>}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 760, margin: '0 auto', padding: '16px 14px 0' }}>
        {(catalog.items || []).length > 4 && (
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
              marginBottom: 14,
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
              gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
              gap: 12,
            }}
          >
            {items.map((item) => {
              const hasDiscount = item.discountEnabled && Number(item.discountPrice) > 0
              const finalPrice = hasDiscount ? Number(item.discountPrice) : Number(item.price)
              const waText = encodeURIComponent(
                `Hola ${catalog.company_name}, me interesa el producto "${item.name}" (${formatCOP(finalPrice)}).`
              )
              return (
                <article
                  key={item.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '1 / 1',
                      background: '#eef2ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: 34, fontWeight: 800, color: accent }}>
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
                    <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>
                      {item.name}
                    </h2>
                    {item.desc && (
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b', lineHeight: 1.35 }}>
                        {item.desc}
                      </p>
                    )}

                    <div style={{ marginTop: 'auto', paddingTop: 10 }}>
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

                      {cleanPhone && (
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${waText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'block',
                            marginTop: 8,
                            textAlign: 'center',
                            padding: '7px 10px',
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
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
