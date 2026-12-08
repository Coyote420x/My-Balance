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

  const [activeSubTab, setActiveSubTab] = useState('productos') // 'productos' | 'qr'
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
        notify('Imagen QR descargada')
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
        style={{ maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row-between" style={{ marginBottom: 8 }}>
          <div>
            <h3 className="card-title">Catálogo · {brandTitle}</h3>
            <div className="card-sub">
              {visibleItems.length} producto{visibleItems.length === 1 ? '' : 's'} visibles ·{' '}
              {syncStatus === 'synced'
                ? 'Sincronizado en la nube'
                : syncStatus === 'syncing'
                ? 'Sincronizando...'
                : 'Guardado en dispositivo'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={(e) => suctionClose(e, onClose)}
          >
            ✕
          </button>
        </div>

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
            className={`chip-option ${activeSubTab === 'qr' ? 'active' : ''}`}
            onClick={() => {
              vibrateSoft(6)
              setActiveSubTab('qr')
            }}
          >
            Código QR y Enlace
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        {activeSubTab === 'productos' ? (
          <>
            {productsList.length === 0 ? (
              <div className="muted" style={{ textAlign: 'center', padding: '24px 10px', fontSize: 13 }}>
                Aún no has creado productos. Crea tus productos primero para armar tu catálogo.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 350, overflowY: 'auto', paddingRight: 2 }}>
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
                        gap: 10,
                        padding: 10,
                        borderRadius: 12,
                        border: '1px solid var(--border)',
                        background: 'var(--surface-sub)',
                        opacity: isVisible ? 1 : 0.55,
                      }}
                    >
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 10,
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: 'var(--card)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: 18,
                          color: 'var(--primary)',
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
                        <strong style={{ fontSize: 13, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {p.name}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700, marginTop: 2 }}>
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
        ) : (
          <div style={{ textAlign: 'center', padding: '10px 4px' }}>
            <div
              style={{
                display: 'inline-block',
                padding: 14,
                borderRadius: 16,
                background: '#ffffff',
                border: '1px solid var(--border)',
                boxShadow: '0 6px 20px rgba(0,0,0,0.06)',
              }}
            >
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR Catálogo ${brandTitle}`} style={{ width: 200, height: 200, display: 'block' }} />
              ) : (
                <div style={{ width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="muted">
                  Generando QR...
                </div>
              )}
            </div>

            <div className="muted" style={{ fontSize: 12, marginTop: 10, wordBreak: 'break-all' }}>
              {catalogUrl}
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleShareQr}>
                Compartir / Guardar QR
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
  )
}
