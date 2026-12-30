import { jsPDF } from 'jspdf'
import { sanitizeHexColor, sanitizeImageUrl } from './security'
import { formatCOP } from './storage'
import { supabase } from './supabase'

const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024 // Máximo 8 MB por imagen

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
    if (!file || !String(file.type || '').startsWith('image/')) {
      return reject(new Error('Solo se permiten archivos de imagen válidos'))
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return reject(new Error('La imagen supera el tamaño máximo permitido (8 MB)'))
    }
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
  const { blob } = await compressProductImage(file, 640, 0.76)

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
      imageUrl: sanitizeImageUrl(catalogImages[p.id] || p.imageUrl || ''),
    }))

  const payload = {
    slug,
    user_id: user?.id || 'local',
    company_name: String(companyName || '').trim() || 'Mi Negocio',
    phone: String(phone || '').trim(),
    theme_color: sanitizeHexColor(themeColor, '#15b881'),
    items: visibleItems,
    updated_at: new Date().toISOString(),
  }

  try {
    localStorage.setItem(`my_balance_public_catalog_${slug}`, JSON.stringify(payload))
  } catch {
    // Si la cuota de localStorage está llena por fotos base64, guardar sin base64 para que la vista previa funcione igual
    try {
      const litePayload = {
        ...payload,
        items: payload.items.map((it) => ({
          ...it,
          imageUrl: String(it.imageUrl || '').startsWith('data:') ? '' : it.imageUrl,
        })),
      }
      localStorage.setItem(`my_balance_public_catalog_${slug}`, JSON.stringify(litePayload))
    } catch {
      // ignore storage quota
    }
  }

  if (supabase && user?.id && !String(user.id).startsWith('local-')) {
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

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('public_catalogs')
        .select('*')
        .eq('slug', cleanSlug)
        .maybeSingle()
      if (!error && data) return data

      const { data: ilikeData, error: ilikeErr } = await supabase
        .from('public_catalogs')
        .select('*')
        .ilike('slug', cleanSlug)
        .limit(1)
        .maybeSingle()
      if (!ilikeErr && ilikeData) return ilikeData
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

function loadHtmlImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null)
    const img = new Image()
    if (!url.startsWith('data:')) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

export async function generateCatalogPdfBlob({ companyName, phone, items = [], primaryColor = '#4f46e5', catalogUrl = '' }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const [r, g, b] = hexToRgb(primaryColor)
  const brand = String(companyName || '').trim() || 'Mi Negocio'
  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

  // Pre-cargar imágenes en paralelo
  const loadedImgs = await Promise.all(items.map((it) => loadHtmlImage(it.imageUrl)))

  const W = 1240
  const H = 1754
  const itemsPerPageFirst = 8
  const itemsPerPageNext = 10

  const pages = []
  let cursor = 0
  while (cursor < items.length || pages.length === 0) {
    const take = pages.length === 0 ? itemsPerPageFirst : itemsPerPageNext
    pages.push({
      entries: items.slice(cursor, cursor + take),
      imgs: loadedImgs.slice(cursor, cursor + take),
      pageIndex: pages.length,
    })
    cursor += take
  }

  const roundRect = (ctx, x, y, rw, rh, rad) => {
    const rr = Math.min(rad, rw / 2, rh / 2)
    ctx.beginPath()
    ctx.moveTo(x + rr, y)
    ctx.arcTo(x + rw, y, x + rw, y + rh, rr)
    ctx.arcTo(x + rw, y + rh, x, y + rh, rr)
    ctx.arcTo(x, y + rh, x, y, rr)
    ctx.arcTo(x, y, x + rw, y, rr)
    ctx.closePath()
  }

  const drawCard = (ctx, x, y, rw, rh, rad = 24, bg = '#ffffff') => {
    ctx.save()
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)'
    ctx.shadowBlur = 24
    ctx.shadowOffsetY = 8
    roundRect(ctx, x, y, rw, rh, rad)
    ctx.fillStyle = bg
    ctx.fill()
    ctx.restore()
    roundRect(ctx, x, y, rw, rh, rad)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  const todayLabel = new Date().toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  pages.forEach(({ entries, imgs, pageIndex }, pIdx) => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    // Fondo estilo BalanceExportModal
    ctx.fillStyle = '#f3f5fb'
    ctx.fillRect(0, 0, W, H)

    const isFirst = pageIndex === 0
    const headerH = isFirst ? 280 : 120

    // Encabezado con degradado profundo
    const grad = ctx.createLinearGradient(0, 0, W, headerH)
    grad.addColorStop(0, '#0f172a')
    grad.addColorStop(0.55, '#1e1b4b')
    grad.addColorStop(1, `rgb(${r}, ${g}, ${b})`)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, headerH)

    if (isFirst) {
      ctx.fillStyle = 'rgba(255,255,255,0.72)'
      ctx.font = `700 20px ${font}`
      ctx.fillText('CATÁLOGO OFICIAL DE LA EMPRESA', 64, 72)

      ctx.fillStyle = '#ffffff'
      ctx.font = `800 54px ${font}`
      ctx.fillText(brand, 64, 136)

      // Píldora de información
      const pillText = [
        `${items.length} producto${items.length === 1 ? '' : 's'}`,
        phone ? `WhatsApp: ${phone}` : '',
      ]
        .filter(Boolean)
        .join('  ·  ')
      ctx.font = `600 22px ${font}`
      const pillW = Math.min(820, ctx.measureText(pillText).width + 48)
      roundRect(ctx, 64, 162, pillW, 46, 23)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.fillText(pillText, 88, 192)

      ctx.fillStyle = 'rgba(255,255,255,0.72)'
      ctx.font = `500 20px ${font}`
      ctx.textAlign = 'right'
      ctx.fillText(`Actualizado: ${todayLabel}`, W - 64, 192)
      ctx.textAlign = 'left'
    } else {
      ctx.fillStyle = '#ffffff'
      ctx.font = `800 30px ${font}`
      ctx.fillText(`CATÁLOGO · ${brand}`, 64, 72)
      ctx.fillStyle = 'rgba(255,255,255,0.72)'
      ctx.font = `600 20px ${font}`
      ctx.textAlign = 'right'
      ctx.fillText(`Página ${pageIndex + 1} de ${pages.length}`, W - 64, 72)
      ctx.textAlign = 'left'
    }

    // Grilla de 2 columnas con tarjetas flotantes
    const marginX = 64
    const colGap = 28
    const rowGap = 26
    const colW = (W - marginX * 2 - colGap) / 2
    const cardH = 310
    const startY = isFirst ? 236 : 148

    entries.forEach((item, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = marginX + col * (colW + colGap)
      const y = startY + row * (cardH + rowGap)

      drawCard(ctx, x, y, colW, cardH, 26, '#ffffff')

      const imgSize = 230
      const imgX = x + 28
      const imgY = y + 40

      // Marco de imagen redondeado
      ctx.save()
      roundRect(ctx, imgX, imgY, imgSize, imgSize, 20)
      ctx.clip()
      const imgEl = imgs[idx]
      if (imgEl) {
        const scale = Math.max(imgSize / imgEl.width, imgSize / imgEl.height)
        const dw = imgEl.width * scale
        const dh = imgEl.height * scale
        ctx.drawImage(imgEl, imgX + (imgSize - dw) / 2, imgY + (imgSize - dh) / 2, dw, dh)
      } else {
        const phGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgSize, imgY + imgSize)
        phGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.14)`)
        phGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.04)`)
        ctx.fillStyle = phGrad
        ctx.fillRect(imgX, imgY, imgSize, imgSize)
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
        ctx.font = `800 72px ${font}`
        ctx.textAlign = 'center'
        ctx.fillText(String(item.name || 'P').charAt(0).toUpperCase(), imgX + imgSize / 2, imgY + 138)
        ctx.textAlign = 'left'
      }
      ctx.restore()

      const hasDiscount = item.discountEnabled && Number(item.discountPrice) > 0
      if (hasDiscount) {
        roundRect(ctx, imgX + 12, imgY + 12, 108, 34, 17)
        ctx.fillStyle = '#ef4444'
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.font = `800 17px ${font}`
        ctx.fillText('OFERTA', imgX + 30, imgY + 35)
      }

      const tx = imgX + imgSize + 24
      const maxTw = colW - imgSize - 76

      // Nombre del producto (hasta 2 líneas)
      ctx.fillStyle = '#0f172a'
      ctx.font = `800 28px ${font}`
      const words = String(item.name || '').split(/\s+/)
      const lines = []
      let cur = ''
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w
        if (ctx.measureText(test).width > maxTw && cur) {
          lines.push(cur)
          cur = w
        } else {
          cur = test
        }
      }
      if (cur) lines.push(cur)
      lines.slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, tx, y + 84 + li * 34)
      })

      // Descripción corta
      if (item.desc) {
        ctx.fillStyle = '#64748b'
        ctx.font = `500 20px ${font}`
        let desc = String(item.desc)
        while (desc.length > 3 && ctx.measureText(desc + '…').width > maxTw) {
          desc = desc.slice(0, -1)
        }
        ctx.fillText(desc.length < String(item.desc).length ? `${desc}…` : desc, tx, y + 162)
      }

      // Línea sutil divisoria antes del precio
      ctx.strokeStyle = '#eef2f7'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(tx, y + 204)
      ctx.lineTo(x + colW - 26, y + 204)
      ctx.stroke()

      const finalPrice = hasDiscount ? Number(item.discountPrice) : Number(item.price)
      const unitTag = item.unit ? ` / ${item.unit}` : ''

      if (hasDiscount) {
        ctx.fillStyle = '#94a3b8'
        ctx.font = `600 20px ${font}`
        const oldStr = `Antes: ${formatCOP(item.price)}`
        ctx.fillText(oldStr, tx, y + 236)
      }

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.font = `800 36px ${font}`
      ctx.fillText(`${formatCOP(finalPrice)}${unitTag}`, tx, y + 278)
    })

    // Pie de página elegante
    ctx.fillStyle = '#94a3b8'
    ctx.font = `600 18px ${font}`
    ctx.textAlign = 'center'
    const footerStr = catalogUrl
      ? `Catálogo oficial generado con My Balance · ${catalogUrl}`
      : `Catálogo oficial generado con My Balance · ${brand}`
    ctx.fillText(footerStr, W / 2, H - 36)
    ctx.textAlign = 'left'

    const pageImg = canvas.toDataURL('image/jpeg', 0.92)
    if (pIdx > 0) doc.addPage()
    doc.addImage(pageImg, 'JPEG', 0, 0, pageW, pageH)
  })

  const blob = doc.output('blob')
  const safeName = brand.replace(/[^a-zA-Z0-9_-]+/g, '-')
  return { blob, fileName: `Catalogo-${safeName}.pdf` }
}
