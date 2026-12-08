import { jsPDF } from 'jspdf'
import { formatCOP } from './storage'
import { supabase } from './supabase'

export function getCatalogSlug(user) {
  if (!user) return 'mi-catalogo'
  const meta = user.user_metadata || {}
  const raw =
    meta.username ||
    meta.company_name ||
    (user.email ? user.email.split('@')[0] : '') ||
    user.id ||
    'mi-catalogo'
  const clean = String(raw)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (clean && clean !== 'mi-negocio') return clean
  return user.id ? `negocio-${String(user.id).slice(0, 8)}` : 'mi-catalogo'
}

export function getPublicCatalogUrl(slug) {
  if (typeof window === 'undefined') return `/?catalogo=${encodeURIComponent(slug)}`
  return `${window.location.origin}/?catalogo=${encodeURIComponent(slug)}`
}

export function compressProductImage(file, maxSize = 640, quality = 0.76) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Formato de imagen inválido'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width)
            width = maxSize
          } else {
            width = Math.round((width * maxSize) / height)
            height = maxSize
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Error al comprimir imagen'))
            resolve({ blob, dataUrl })
          },
          'image/jpeg',
          quality
        )
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export async function uploadCatalogProductImage(userId, productId, file) {
  const { blob, dataUrl } = await compressProductImage(file, 640, 0.76)

  if (supabase && navigator.onLine && userId && !String(userId).startsWith('local-')) {
    try {
      const path = `${userId}/${productId}.jpg`
      const { error } = await supabase.storage
        .from('catalog-images')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true })

      if (!error) {
        const { data } = supabase.storage.from('catalog-images').getPublicUrl(path)
        if (data?.publicUrl) {
          return { url: `${data.publicUrl}?v=${Date.now()}`, isCloud: true }
        }
      }
    } catch {
      // Fallback a dataUrl comprimido si el bucket aún no existe
    }
  }

  // Fallback ligero (~25 KB) para que funcione de inmediato sin depender del bucket
  const compact = await compressProductImage(file, 400, 0.65)
  return { url: compact.dataUrl, isCloud: false }
}

export async function syncPublicCatalog({ user, companyName, phone, productsList, catalogImages = {}, hiddenIds = {}, themeColor = '#4f46e5' }) {
  const slug = getCatalogSlug(user)
  const visibleItems = (productsList || [])
    .filter((p) => !hiddenIds[p.id])
    .map((p) => ({
      id: p.id,
      name: p.name,
      desc: p.desc || '',
      price: Number(p.price) || 0,
      discountEnabled: Boolean(p.discountEnabled),
      discountPrice: Number(p.discountPrice) || 0,
      unit: p.unit || '',
      imageUrl: catalogImages[p.id] || p.imageUrl || '',
    }))

  const payload = {
    slug,
    user_id: user?.id || 'local',
    company_name: String(companyName || '').trim() || 'Mi Negocio',
    phone: String(phone || '').trim(),
    theme_color: themeColor || '#4f46e5',
    items: visibleItems,
    updated_at: new Date().toISOString(),
  }

  try {
    localStorage.setItem(`my_balance_public_catalog_${slug}`, JSON.stringify(payload))
  } catch {
    // ignore storage quota
  }

  if (supabase && navigator.onLine && user?.id && !String(user.id).startsWith('local-')) {
    try {
      const { error } = await supabase
        .from('public_catalogs')
        .upsert(payload, { onConflict: 'slug' })
      return { ok: !error, slug, error: error?.message || null }
    } catch (err) {
      return { ok: false, slug, error: err?.message || 'Error de red' }
    }
  }

  return { ok: false, slug, error: 'offline' }
}

export async function fetchPublicCatalog(slug) {
  const cleanSlug = String(slug || '').trim()
  if (!cleanSlug) return null

  if (supabase && navigator.onLine) {
    try {
      const { data, error } = await supabase
        .from('public_catalogs')
        .select('*')
        .eq('slug', cleanSlug)
        .maybeSingle()
      if (!error && data) return data
    } catch {
      // fallback a cache local
    }
  }

  try {
    const raw = localStorage.getItem(`my_balance_public_catalog_${cleanSlug}`)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return null
}

function hexToRgb(hex) {
  const clean = String(hex || '#4f46e5').replace('#', '')
  if (clean.length !== 6) return [79, 70, 229]
  const num = parseInt(clean, 16)
  if (Number.isNaN(num)) return [79, 70, 229]
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

async function loadImageAsDataUrl(url) {
  if (!url) return null
  if (url.startsWith('data:image/')) return url
  try {
    const res = await fetch(url, { mode: 'cors' })
    const blob = await res.blob()
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export async function generateCatalogPdfBlob({ companyName, phone, items = [], primaryColor = '#4f46e5', catalogUrl = '' }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const [r, g, b] = hexToRgb(primaryColor)
  const brand = String(companyName || '').trim() || 'Mi Negocio'

  const drawHeader = (pageNum) => {
    doc.setFillColor(r, g, b)
    doc.rect(0, 0, pageW, pageNum === 1 ? 34 : 18, 'F')

    doc.setTextColor(255, 255, 255)
    if (pageNum === 1) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.text('CATÁLOGO DE PRODUCTOS', 14, 11)
      doc.setFontSize(20)
      doc.text(brand, 14, 21)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      const sub = [phone ? `WhatsApp: ${phone}` : '', `${items.length} productos disponibles`]
        .filter(Boolean)
        .join('  ·  ')
      doc.text(sub, 14, 28)
    } else {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.text(`CATÁLOGO · ${brand}`, 14, 11.5)
    }
  }

  drawHeader(1)

  let y = 42
  const cardH = 34
  const gap = 5
  const colW = (pageW - 28 - gap) / 2
  let col = 0
  let pageNum = 1

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (y + cardH > pageH - 18) {
      doc.addPage()
      pageNum += 1
      drawHeader(pageNum)
      y = 26
      col = 0
    }

    const x = 14 + col * (colW + gap)

    // Tarjeta estilo comprobante
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(x, y, colW, cardH, 3, 3, 'FD')

    // Imagen o placeholder
    const imgSize = 26
    const imgX = x + 4
    const imgY = y + 4
    const imgData = await loadImageAsDataUrl(item.imageUrl)
    if (imgData) {
      try {
        doc.addImage(imgData, 'JPEG', imgX, imgY, imgSize, imgSize)
      } catch {
        doc.setFillColor(238, 242, 255)
        doc.roundedRect(imgX, imgY, imgSize, imgSize, 2, 2, 'F')
      }
    } else {
      doc.setFillColor(238, 242, 255)
      doc.roundedRect(imgX, imgY, imgSize, imgSize, 2, 2, 'F')
      doc.setTextColor(r, g, b)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.text(String(item.name || 'P').charAt(0).toUpperCase(), imgX + imgSize / 2, imgY + 15, { align: 'center' })
    }

    const textX = imgX + imgSize + 4
    const maxTextW = colW - imgSize - 11

    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.5)
    const nameLines = doc.splitTextToSize(String(item.name || ''), maxTextW).slice(0, 2)
    doc.text(nameLines, textX, y + 9)

    let infoY = y + 9 + nameLines.length * 4.2
    if (item.desc) {
      doc.setTextColor(100, 116, 139)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      const descLines = doc.splitTextToSize(String(item.desc), maxTextW).slice(0, 1)
      doc.text(descLines, textX, infoY)
      infoY += 4.2
    }

    const hasDiscount = item.discountEnabled && Number(item.discountPrice) > 0
    const finalPrice = hasDiscount ? Number(item.discountPrice) : Number(item.price)
    const unitTag = item.unit ? ` / ${item.unit}` : ''

    if (hasDiscount) {
      doc.setTextColor(148, 163, 184)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.text(`Antes: ${formatCOP(item.price)}`, textX, y + cardH - 9)
    }

    doc.setTextColor(r, g, b)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11.5)
    doc.text(`${formatCOP(finalPrice)}${unitTag}`, textX, y + cardH - 4.2)

    if (col === 0) {
      col = 1
    } else {
      col = 0
      y += cardH + gap
    }
  }

  // Pie de página
  doc.setTextColor(148, 163, 184)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  const footerText = catalogUrl ? `Catálogo digital: ${catalogUrl}` : `Generado con My Balance · ${brand}`
  doc.text(footerText, pageW / 2, pageH - 8, { align: 'center' })

  const blob = doc.output('blob')
  const safeName = brand.replace(/[^a-zA-Z0-9_-]+/g, '-')
  return { blob, fileName: `Catalogo-${safeName}.pdf` }
}
