import { useEffect, useRef } from 'react'

/**
 * Fondo interactivo Glass Coins sobre blanco (#ffffff):
 * - 10 monedas 3D gruesas con canto satinado, doble bisel y tinte cristalino esmeralda/azul marino
 * - Corriente diagonal continua (stream) con balanceo en onda (rocking + ripple)
 * - Parallax al mover el cursor, impulso (flick) al pasar rápido y onda de volteo (pulse) al hacer clic
 */
export default function GlassCoinsBg() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let rafId = 0
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const COUNT = 10
    const coins = Array.from({ length: COUNT }, (_, i) => ({
      phase: i / COUNT,
      flickVel: 0,
      flickAngle: 0,
      pulseBoost: 0,
      screenX: 0,
      screenY: 0,
      screenR: 0,
    }))

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0, lastX: 0.5, lastY: 0.5 }

    const onMove = (e) => {
      const nx = e.clientX / Math.max(1, w)
      const ny = e.clientY / Math.max(1, h)
      pointer.vx = nx - pointer.lastX
      pointer.vy = ny - pointer.lastY
      pointer.lastX = nx
      pointer.lastY = ny
      pointer.tx = nx
      pointer.ty = ny

      const speed = Math.hypot(pointer.vx, pointer.vy)
      if (speed > 0.008) {
        coins.forEach((c) => {
          const dist = Math.hypot(e.clientX - c.screenX, e.clientY - c.screenY)
          if (dist < c.screenR * 1.45) {
            c.flickVel += Math.min(speed * 18, 0.38) * (pointer.vx >= 0 ? 1 : -1)
          }
        })
      }
    }

    const onClick = (e) => {
      coins.forEach((c) => {
        const dist = Math.hypot(e.clientX - c.screenX, e.clientY - c.screenY)
        const falloff = Math.max(0, 1 - dist / Math.max(w * 0.55, 360))
        if (falloff > 0.05) {
          c.pulseBoost = Math.max(c.pulseBoost, falloff * 1.25)
        }
      })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onClick, { passive: true })

    let start = performance.now()

    const drawCoin = (c, t) => {
      const progress = (c.phase + t * 0.085) % 1
      const depth = progress // 0 = lejos arriba-izq, 1 = cerca abajo-der
      const px = (pointer.x - 0.5) * (34 + depth * 46)
      const py = (pointer.y - 0.5) * (24 + depth * 36)

      const sway = Math.sin(progress * Math.PI * 2 + t * 0.7) * 28
      const cx = w * (-0.08 + progress * 1.16) + sway + px
      const cy = h * (-0.08 + progress * 1.16) - sway * 0.45 + py
      const r = (26 + depth * 56) * (Math.min(w, h) / 900 + 0.35)

      c.screenX = cx
      c.screenY = cy
      c.screenR = r

      // Balanceo ondulatorio (rocking) + flick + pulse
      const ripple = Math.sin(t * 2.1 - progress * 4.2) * 0.52
      const rockAngle = 1.05 + ripple + c.flickAngle - c.pulseBoost * 0.95
      const cosA = Math.max(0.18, Math.abs(Math.cos(rockAngle)))
      const sinA = Math.sin(rockAngle)
      const thickness = r * 0.24 * Math.abs(sinA)
      const tilt = 0.21 // ~12 deg

      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(tilt)

      // Sombra suave sobre blanco
      ctx.save()
      ctx.translate(6 + depth * 8, 12 + depth * 10)
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 0.96, r * cosA * 0.96, 0, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(17, 34, 59, ${0.06 + depth * 0.06})`
      ctx.fill()
      ctx.restore()

      // Canto 3D satinado (frost)
      const rimGrad = ctx.createLinearGradient(-r, -thickness, r, thickness)
      rimGrad.addColorStop(0, 'rgba(17, 34, 59, 0.32)')
      rimGrad.addColorStop(0.35, 'rgba(26, 177, 120, 0.36)')
      rimGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0.85)')
      rimGrad.addColorStop(1, 'rgba(17, 34, 59, 0.28)')

      ctx.beginPath()
      ctx.ellipse(0, thickness, r, r * cosA, 0, 0, Math.PI * 2)
      ctx.fillStyle = rimGrad
      ctx.fill()

      // Cara frontal translúcida con refracción esmeralda/navy
      const faceGrad = ctx.createLinearGradient(-r, -r * cosA, r, r * cosA)
      faceGrad.addColorStop(0, 'rgba(255, 255, 255, 0.86)')
      faceGrad.addColorStop(0.45, 'rgba(26, 177, 120, 0.22)')
      faceGrad.addColorStop(0.85, 'rgba(17, 34, 59, 0.16)')
      faceGrad.addColorStop(1, 'rgba(255, 255, 255, 0.72)')

      ctx.beginPath()
      ctx.ellipse(0, 0, r, r * cosA, 0, 0, Math.PI * 2)
      ctx.fillStyle = faceGrad
      ctx.fill()

      // Doble bisel especular
      ctx.lineWidth = Math.max(1.5, r * 0.055)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
      ctx.stroke()

      ctx.beginPath()
      ctx.ellipse(0, 0, r * 0.82, r * cosA * 0.82, 0, 0, Math.PI * 2)
      ctx.lineWidth = Math.max(1, r * 0.025)
      ctx.strokeStyle = 'rgba(26, 177, 120, 0.42)'
      ctx.stroke()

      // Reflejo especular superior izquierdo
      ctx.beginPath()
      ctx.ellipse(-r * 0.22, -r * cosA * 0.28, r * 0.48, r * cosA * 0.24, -0.35, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)'
      ctx.fill()

      ctx.restore()
    }

    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      const t = (now - start) / 1000
      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08

      ctx.clearRect(0, 0, w, h)

      // Ordenar por profundidad para superposición correcta
      const sorted = [...coins].sort((a, b) => ((a.phase + t * 0.085) % 1) - ((b.phase + t * 0.085) % 1))
      sorted.forEach((c) => {
        c.flickAngle += c.flickVel
        c.flickVel *= 0.92
        c.flickAngle *= 0.94
        c.pulseBoost *= 0.93
        drawCoin(c, t)
      })
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onClick)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  )
}
