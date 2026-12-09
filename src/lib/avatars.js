const avatarModules = import.meta.glob('../assets/avatars/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
})

const sortedAvatarEntries = Object.entries(avatarModules).sort(([a], [b]) =>
  a.localeCompare(b, undefined, { numeric: true })
)
const PRO_AVATAR_START = Math.max(0, sortedAvatarEntries.length - 18)

export const PRESET_AVATARS = sortedAvatarEntries.map(([path, src], idx) => ({
  id: path.split('/').pop(),
  src,
  isPro: idx >= PRO_AVATAR_START,
}))

export function isProAvatarSrc(src) {
  if (!src) return false
  return PRESET_AVATARS.some((av) => av.isPro && av.src === src)
}

export function compressImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Archivo de imagen inválido'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = maxSize
        canvas.height = maxSize
        const ctx = canvas.getContext('2d')
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
