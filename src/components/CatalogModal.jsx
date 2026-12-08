import QRCode from 'qrcode'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  generateCatalogPdfBlob,
  getCatalogSlug,
  getPublicCatalogUrl,
  syncPublicCatalog,
  uploadCatalogProductImage,
} from '../lib/catalog'
import { vibrateSoft } from '../lib/haptics'
import { suctionClose } from '../lib/modalSuction'
import { formatCOP } from '../lib/storage'

export default function CatalogModal({
  user,
  companyName,
  phone,
  productsList = [],
  catalogImages = {},
  catalogHidden = {},
  onUpdateCatalogMeta,
  onClose,
  notify,
}) {
  const brandTitle = String(companyName || '').trim() || 'Mi Negocio'
  const slug = useMemo(() => getCatalogSlug(user), [user])
  const catalogUrl = useMemo(() => getPublicCatalogUrl(slug), [slug])

  const [activeSubTab, setActiveSubTab] = useState('productos') // 'productos' | 'preview' | 'qr'
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [uploadingId, setUploadingId] = useState(null)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [syncStatus, setSyncStatus] = useState('idle') // 'idle' | 'syncing' | 'synced' | 'local'
  const fileInputRef = useRef(null)
  const targetProdIdRef = useRef(null)

  const primaryColor = useMemo(() => {
    try {
      const val = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()
      return val && val.startsWith('#') ? val : '#4f46e5'
    } catch {
      return '#4f46e5'
    }
  }, [])

  const visibleItems = useMemo(
    () =>
      productsList
        .filter((p) => !catalogHidden[p.id])
        .map((p) => ({
          id: p.id,
          name: p.name,
          desc: p.desc || '',
          price: Number(p.price) || 0,
          discountEnabled: Boolean(p.discountEnabled),
          discountPrice: Number(p.discountPrice) || 0,
          unit: p.unit || '',
          imageUrl: catalogImages[p.id] || p.imageUrl || '',
        })),
    [productsList, catalogHidden, catalogImages]
  )

  useEffect(() => {
    let active = true
    QRCode.toDataURL(catalogUrl, {
      width: 320,
      margin: 2,
      color: { dark: primaryColor, light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [catalogUrl, primaryColor])

  useEffect(() => {
    let active = true
    setSyncStatus('syncing')
    syncPublicCatalog({
      user,
      companyName: brandTitle,
      phone,
      productsList,
      catalogImages,
      hiddenIds: catalogHidden,
      themeColor: primaryColor,
    }).then((res) => {
      if (!active) return
      setSyncStatus(res.ok ? 'synced' : 'local')
    })
    return () => {
      active = false
    }
  }, [user, brandTitle, phone, productsList, catalogImages, catalogHidden, primaryColor])

  const handlePickImage = (prodId) => {
    targetProdIdRef.current = prodId
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.click()
    }
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    const prodId = targetProdIdRef.current
    if (!file || !prodId) return
    vibrateSoft(10)
    setUploadingId(prodId)
    try {
      const { url, isCloud } = await uploadCatalogProductImage(user?.id, prodId, file)
      onUpdateCatalogMeta?.({
        catalogImages: { ...catalogImages, [prodId]: url },
      })
      notify(isCloud ? 'Imagen subida al catálogo' : 'Imagen guardada en el catálogo')
    } catch (err) {
      notify(err?.message || 'No se pudo procesar la imagen')
    } finally {
      setUploadingId(null)
    }
  }

  const toggleProductVisibility = (prodId) => {
    vibrateSoft(8)
    const nextHidden = { ...catalogHidden }
    if (nextHidden[prodId]) delete nextHidden[prodId]
    else nextHidden[prodId] = true
    onUpdateCatalogMeta?.({ catalogHidden: nextHidden })
  }

  const handleSharePdf = async () => {
    if (visibleItems.length === 0) {
      notify('Activa al menos un producto visible para compartir el catálogo')
      return
    }
    vibrateSoft(12)
    setGeneratingPdf(true)
    try {
      const { blob, fileName } = await generateCatalogPdfBlob({
        companyName: brandTitle,
        phone,
        items: visibleItems,
        primaryColor,
        catalogUrl,
      })
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' })
      if (navigator.share && navigator.canShare?.({ files: [pdfFile] })) {
        await navigator.share({
          title: `Catálogo · ${brandTitle}`,
          text: `Te comparto nuestro catálogo de ${brandTitle}`,
          files: [pdfFile],
        })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 4000)
        notify('Catálogo PDF descargado')
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        notify('No se pudo generar el PDF del catálogo')
      }
    } finally {
      setGeneratingPdf(false)
    }
  }

  const handleShareQr = async () => {
    if (!qrDataUrl) return
    vibrateSoft(10)
    try {
      const res = await fetch(qrDataUrl)
      const blob = await res.blob()
      const file = new File([blob], `QR-Catalogo-${brandTitle.replace(/[^a-zA-Z0-9_-]+/g, '-')}.png`, {
        type: 'image/png',
      })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `QR Catálogo · ${brandTitle}`,
          text: `Escanea este QR para ver el catálogo de ${brandTitle}: ${catalogUrl}`,
          files: [file],
        })
      } else {
        const a = document.createElement('a')
        a.href = qrDataUrl
        a.download = `QR-Catalogo-${brandTitle.replace(/[^a-zA-Z0-9_-]+/g, '-')}.png`
        a.click()
        notify('QR listo para compartir')
      }
    } catch (err) {
      if (err?.name !== 'AbortError') notify('No se pudo compartir el QR')
    }
  }

  const handleCopyLink = async () => {
    vibrateSoft(8)
    try {
      await navigator.clipboard.writeText(catalogUrl)
      notify('Enlace del catálogo copiado')
    } catch {
      notify('No se pudo copiar el enlace')
    }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => suctionClose(e, onClose)}>
      <div
        className="receipt-card"
        style={{
          maxWidth: 520,
          maxHeight: '92vh',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado premium estilo BalanceExportModal */}
        <div
          style={{
            background: `linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, ${primaryColor} 100%)`,
            color: '#ffffff',
            padding: '18px 18px 16px',
            position: 'relative',
          }}
        >
          <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.09em', opacity: 0.78, textTransform: 'uppercase' }}>
                Catálogo oficial de la empresa
              </div>
              <h3 style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: '#ffffff' }}>
                {brandTitle}
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.14)',
                    color: '#ffffff',
                  }}
                >
                  {visibleItems.length} producto{visibleItems.length === 1 ? '' : 's'} visibles
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: syncStatus === 'synced' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255,255,255,0.12)',
                    color: '#ffffff',
                  }}
                >
                  {syncStatus === 'synced'
                    ? 'En línea'
                    : syncStatus === 'syncing'
                    ? 'Sincronizando...'
                    : 'Guardado local'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => suctionClose(e, onClose)}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(255,255,255,0.1)',
                color: '#ffffff',
                cursor: 'pointer',
                fontWeight: 700,
              }}
              aria-label="Cerrar catálogo"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Contenido */}
        <div
          style={{
            padding: '14px 16px 16px',
            overflowY: 'auto',
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border) transparent',
          }}
        >
          <div className="chip-box" style={{ marginBottom: 12 }}>
            <button
              type="button"
              className={`chip-option ${activeSubTab === 'productos' ? 'active' : ''}`}
              onClick={() => {
                vibrateSoft(6)
                setActiveSubTab('productos')
              }}
            >
              Productos ({productsList.length})
            </button>
            <button
              type="button"
              className={`chip-option ${activeSubTab === 'preview' ? 'active' : ''}`}
              onClick={() => {
                vibrateSoft(6)
                setActiveSubTab('preview')
              }}
            >
              Vista previa
            </button>
            <button
              type="button"
              className={`chip-option ${activeSubTab === 'qr' ? 'active' : ''}`}
              onClick={() => {
                vibrateSoft(6)
                setActiveSubTab('qr')
              }}
            >
              QR
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {activeSubTab === 'productos' && (
            <>
              {productsList.length === 0 ? (
                <div className="muted" style={{ textAlign: 'center', padding: '24px 10px', fontSize: 13 }}>
                  Aún no has creado productos. Crea tus productos primero para armar tu catálogo.
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    maxHeight: 330,
                    overflowY: 'auto',
                    paddingRight: 4,
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'var(--border) transparent',
                  }}
                >
                  {productsList.map((p) => {
                    const imgUrl = catalogImages[p.id] || p.imageUrl || ''
                    const isVisible = !catalogHidden[p.id]
                    const hasDiscount = p.discountEnabled && Number(p.discountPrice) > 0
                    const displayPrice = hasDiscount ? Number(p.discountPrice) : Number(p.price)
                    return (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: 10,
                          borderRadius: 14,
                          border: '1px solid var(--border)',
                          background: 'var(--surface-sub)',
                          opacity: isVisible ? 1 : 0.52,
                          transition: 'opacity 0.2s ease',
                        }}
                      >
                        <div
                          onClick={() => handlePickImage(p.id)}
                          title="Toca para subir o cambiar foto"
                          style={{
                            width: 60,
                            height: 60,
                            borderRadius: 12,
                            overflow: 'hidden',
                            flexShrink: 0,
                            background: 'var(--card)',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: 20,
                            color: 'var(--primary)',
                            cursor: 'pointer',
                            position: 'relative',
                          }}
                        >
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={p.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            String(p.name || 'P').charAt(0).toUpperCase()
                          )}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ fontSize: 13.5, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.name}
                          </strong>
                          <div style={{ fontSize: 12.5, color: 'var(--primary)', fontWeight: 800, marginTop: 2 }}>
                            {formatCOP(displayPrice)}
                            {p.unit ? ` / ${p.unit}` : ''}
                            {hasDiscount && (
                              <span className="muted" style={{ textDecoration: 'line-through', marginLeft: 6, fontWeight: 400 }}>
                                {formatCOP(p.price)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ marginTop: 6, padding: '4px 10px', fontSize: 11 }}
                            disabled={uploadingId === p.id}
                            onClick={() => handlePickImage(p.id)}
                          >
                            {uploadingId === p.id
                              ? 'Subiendo...'
                              : imgUrl
                              ? 'Cambiar foto'
                              : 'Subir imagen'}
                          </button>
                        </div>

                        <label className="switch" title={isVisible ? 'Visible en catálogo' : 'Oculto en catálogo'}>
                          <input
                            type="checkbox"
                            checked={isVisible}
                            onChange={() => toggleProductVisibility(p.id)}
                          />
                          <span className="switch-slider" />
                        </label>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {activeSubTab === 'preview' && (
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                border: '1px solid var(--border)',
                background: '#f3f5fb',
                color: '#0f172a',
                maxHeight: 340,
                overflowY: 'auto',
                scrollbarWidth: 'thin',
              }}
            >
              <div
                style={{
                  background: `linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, ${primaryColor} 100%)`,
                  color: '#ffffff',
                  padding: '14px 14px 12px',
                }}
              >
                <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', opacity: 0.78 }}>
                  CATÁLOGO OFICIAL DE LA EMPRESA
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>{brandTitle}</div>
                <div style={{ fontSize: 10, opacity: 0.88, marginTop: 4 }}>
                  {visibleItems.length} producto{visibleItems.length === 1 ? '' : 's'}
                  {phone ? ` · WhatsApp: ${phone}` : ''}
                </div>
              </div>

              {visibleItems.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', fontSize: 12, color: '#64748b' }}>
                  No hay productos visibles para mostrar en la vista previa.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 8,
                    padding: 10,
                  }}
                >
                  {visibleItems.map((it) => {
                    const hasDiscount = it.discountEnabled && Number(it.discountPrice) > 0
                    const finalPrice = hasDiscount ? Number(it.discountPrice) : Number(it.price)
                    return (
                      <div
                        key={it.id}
                        style={{
                          background: '#ffffff',
                          borderRadius: 12,
                          padding: 8,
                          border: '1px solid rgba(15,23,42,0.06)',
                          boxShadow: '0 4px 12px rgba(15,23,42,0.05)',
                          display: 'flex',
                          gap: 8,
                          alignItems: 'center',
                        }}
                      >
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 9,
                            overflow: 'hidden',
                            background: '#eef2ff',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            color: primaryColor,
                            position: 'relative',
                          }}
                        >
                          {it.imageUrl ? (
                            <img src={it.imageUrl} alt={it.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            String(it.name || 'P').charAt(0).toUpperCase()
                          )}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {it.name}
                          </div>
                          {hasDiscount && (
                            <div style={{ fontSize: 9, color: '#94a3b8', textDecoration: 'line-through' }}>
                              {formatCOP(it.price)}
                            </div>
                          )}
                          <div style={{ fontSize: 12, fontWeight: 800, color: primaryColor }}>
                            {formatCOP(finalPrice)}
                            {it.unit ? <span style={{ fontSize: 9, fontWeight: 500, color: '#64748b' }}> / {it.unit}</span> : null}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'qr' && (
            <div style={{ textAlign: 'center', padding: '10px 4px' }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: 14,
                  borderRadius: 18,
                  background: '#ffffff',
                  border: '1px solid var(--border)',
                  boxShadow: '0 10px 26px rgba(15, 23, 42, 0.12)',
                }}
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QR Catálogo ${brandTitle}`} style={{ width: 196, height: 196, display: 'block' }} />
                ) : (
                  <div style={{ width: 196, height: 196, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="muted">
                    Generando QR...
                  </div>
                )}
              </div>

              <div className="muted" style={{ fontSize: 11.5, marginTop: 10, wordBreak: 'break-all' }}>
                {catalogUrl}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleShareQr}>
                  Compartir QR
                </button>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={handleCopyLink}>
                  Copiar enlace
                </button>
              </div>
              <a
                href={catalogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
                style={{ width: '100%', marginTop: 8, display: 'inline-flex', justifyContent: 'center', textDecoration: 'none' }}
              >
                Abrir vista previa del catálogo
              </a>
            </div>
          )}

          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={generatingPdf}
              onClick={handleSharePdf}
            >
              {generatingPdf ? 'Generando PDF...' : 'Compartir Catálogo PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
