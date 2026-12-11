import { useEffect, useRef } from 'react'

/**
 * Interference Ribbons (64 filamentos 3D con mezcla aditiva):
 * - Cinta diagonal (~42°) con ondas en S, torsión 3D (twist + spin) y picos de interferencia
 * - Hover Boost: aumenta brillo y velocidad suave mientras el cursor está encima
 * - Hover Pulses: destellos blanco-plateados individuales por cada hebra cruzada
 * - Click Pulse (pointerdown): pulso masivo simultáneo en los 64 filamentos en ambos sentidos
 */
export default function InterferenceRibbonsBg() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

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

    const STRANDS = 64
    const SEGMENTS = 56
    const hoverPulses = [] // { strand, u, dir, life }
    const clickPulses = [] // { u, life }

    let isHovering = false
    let hoverAmount = 0
    let lastMouseX = -1
    let lastMouseY = -1

    // Proyecta un punto de pantalla (x, y) a coordenada longitudinal u ∈ [0, 1] sobre la diagonal ~42°
    const projectToU = (mx, my) => {
      const dx = w * 1.15
      const dy = -h * 1.05
      const lenSq = dx * dx + dy * dy
      if (lenSq < 1) return 0.5
      const px = mx - -w * 0.08
      const py = my - h * 1.02
      return Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq))
    }

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const inside = mx >= 0 && mx <= rect.width && my >= 0 && my <= rect.height
      isHovering = inside

      if (inside && lastMouseX >= 0) {
        const dist = Math.hypot(mx - lastMouseX, my - lastMouseY)
        if (dist > 3) {
          const u = projectToU(mx, my)
          const count = Math.min(6, Math.max(1, Math.floor(dist / 10)))
          for (let k = 0; k < count; k++) {
            const s = Math.floor(Math.random() * STRANDS)
            hoverPulses.push({
              strand: s,
              u,
              dir: Math.random() > 0.5 ? 1 : -1,
              life: 1.0,
            })
          }
          if (hoverPulses.length > 140) hoverPulses.splice(0, hoverPulses.length - 140)
        }
      }
      lastMouseX = mx
      lastMouseY = my
    }

    const onPointerDown = (e) => {
      const rect = canvas.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const u = projectToU(mx, my)
      clickPulses.push({ u, life: 1.0 })
      if (clickPulses.length > 8) clickPulses.shift()
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    let rafId = 0
    let time = 0
    let lastNow = performance.now()

    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - lastNow) / 1000)
      lastNow = now

      hoverAmount += ((isHovering ? 1 : 0) - hoverAmount) * 0.08
      const speedMult = 1 + hoverAmount * 0.55
      time += dt * 0.7 * speedMult

      // Actualizar pulsos
      for (let i = hoverPulses.length - 1; i >= 0; i--) {
        const p = hoverPulses[i]
        p.u += p.dir * dt * 0.85
        p.life -= dt * 1.15
        if (p.life <= 0 || p.u < -0.05 || p.u > 1.05) hoverPulses.splice(i, 1)
      }
      for (let i = clickPulses.length - 1; i >= 0; i--) {
        clickPulses[i].life -= dt * 0.95
        if (clickPulses[i].life <= 0) clickPulses.splice(i, 1)
      }

      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'

      const startX = -w * 0.08
      const startY = h * 1.02
      const dirX = w * 1.16
      const dirY = -h * 1.04
      const len = Math.hypot(dirX, dirY) || 1
      const perpX = -dirY / len
      const perpY = dirX / len
      const ribbonHalfWidth = Math.min(w, h) * 0.17

      for (let s = 0; s < STRANDS; s++) {
        const sNorm = (s / (STRANDS - 1)) * 2 - 1 // -1 .. +1
        const stripe = 0.5 + 0.5 * Math.sin(sNorm * Math.PI * 2.2 - time * 0.9)
        const rCol = Math.round(26 + stripe * 65)
        const gCol = Math.round(177 + stripe * 55)
        const bCol = Math.round(120 + stripe * 110)

        ctx.beginPath()
        let avgDepth = 0

        for (let j = 0; j <= SEGMENTS; j++) {
          const u = j / SEGMENTS
          const baseX = startX + dirX * u
          const baseY = startY + dirY * u

          // Onda S + torsión 3D
          const sWave = Math.sin(u * Math.PI * 2.0 + time * 0.85) * (Math.min(w, h) * 0.075)
          const twistAngle = u * Math.PI * 1.6 + time * 0.45 + sNorm * 0.15
          const cosT = Math.cos(twistAngle)
          const sinT = Math.sin(twistAngle)

          const offset = sNorm * ribbonHalfWidth * cosT + sWave
          const px = baseX + perpX * offset
          const py = baseY + perpY * offset

          avgDepth += sNorm * sinT
          if (j === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }

        avgDepth /= SEGMENTS + 1
        const depthAlpha = 0.14 + (avgDepth * 0.5 + 0.5) * 0.22 + hoverAmount * 0.08
        ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${depthAlpha.toFixed(3)})`
        ctx.lineWidth = 1.2 + (avgDepth * 0.5 + 0.5) * 0.7
        ctx.stroke()

        // Destellos individuales de hoverPulses en esta hebra
        for (let k = 0; k < hoverPulses.length; k++) {
          const hp = hoverPulses[k]
          if (hp.strand !== s) continue
          const u = hp.u
          const sWave = Math.sin(u * Math.PI * 2.0 + time * 0.85) * (Math.min(w, h) * 0.075)
          const twistAngle = u * Math.PI * 1.6 + time * 0.45 + sNorm * 0.15
          const offset = sNorm * ribbonHalfWidth * Math.cos(twistAngle) + sWave
          const px = startX + dirX * u + perpX * offset
          const py = startY + dirY * u + perpY * offset

          ctx.beginPath()
          ctx.arc(px, py, 2.6, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(240, 253, 244, ${(hp.life * 0.9).toFixed(3)})`
          ctx.fill()
        }
      }

      // Pulsos masivos de clic propagándose en ambos sentidos por los 64 filamentos
      clickPulses.forEach((cp) => {
        const spread = (1 - cp.life) * 0.65
        ;[cp.u - spread, cp.u + spread].forEach((u) => {
          if (u < -0.05 || u > 1.05) return
          const sWave = Math.sin(u * Math.PI * 2.0 + time * 0.85) * (Math.min(w, h) * 0.075)
          const twistAngle = u * Math.PI * 1.6 + time * 0.45
          const halfW = ribbonHalfWidth * Math.cos(twistAngle)
          const cx = startX + dirX * u + perpX * sWave
          const cy = startY + dirY * u + perpY * sWave

          const grad = ctx.createLinearGradient(
            cx - perpX * halfW,
            cy - perpY * halfW,
            cx + perpX * halfW,
            cy + perpY * halfW
          )
          grad.addColorStop(0, 'rgba(255,255,255,0)')
          grad.addColorStop(0.5, `rgba(255,255,255,${(cp.life * 0.85).toFixed(3)})`)
          grad.addColorStop(1, 'rgba(255,255,255,0)')

          ctx.beginPath()
          ctx.moveTo(cx - perpX * halfW, cy - perpY * halfW)
          ctx.lineTo(cx + perpX * halfW, cy + perpY * halfW)
          ctx.strokeStyle = grad
          ctx.lineWidth = 14 * cp.life + 2
          ctx.stroke()
        })
      })

      ctx.globalCompositeOperation = 'source-over'
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  )
}
