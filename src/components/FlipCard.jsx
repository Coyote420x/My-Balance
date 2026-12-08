import { useEffect, useRef, useState } from 'react'
import './FlipCard.css'

export default function FlipCard({
  front,
  back,
  radius = 16,
  tiltMax = 10,
  hoverScale = 1.025,
  height = 290,
  className = '',
  style,
}) {
  const rootRef = useRef(null)
  const rotorRef = useRef(null)
  const shadowRef = useRef(null)
  const [flipped, setFlipped] = useState(false)

  const physRef = useRef({
    turn: 0,
    vTurn: 0,
    targetTurn: 0,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    scale: 1,
    targetScale: 1,
    rafId: 0,
    lastTime: 0,
    dragging: false,
    startX: 0,
    moved: 0,
    startTurn: 0,
  })

  const runSpring = () => {
    const p = physRef.current
    if (p.rafId) return
    p.lastTime = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - p.lastTime) / 1000))
      p.lastTime = now

      if (!p.dragging) {
        const steps = Math.max(1, Math.ceil(dt / (1 / 240)))
        const h = dt / steps
        const k = 175
        const d = 20
        for (let i = 0; i < steps; i++) {
          const a = -k * (p.turn - p.targetTurn) - d * p.vTurn
          p.vTurn += a * h
          p.turn += p.vTurn * h
        }
      }

      const lerp = 1 - Math.exp(-dt * 14)
      p.tiltX += (p.targetTiltX - p.tiltX) * lerp
      p.tiltY += (p.targetTiltY - p.tiltY) * lerp
      p.scale += (p.targetScale - p.scale) * lerp

      if (rotorRef.current) {
        rotorRef.current.style.transform = `scale(${p.scale.toFixed(4)}) rotateX(${p.tiltX.toFixed(2)}deg) rotateY(${(p.turn + p.tiltY).toFixed(2)}deg)`
      }

      if (shadowRef.current) {
        const rad = (p.turn * Math.PI) / 180
        const facing = Math.abs(Math.cos(rad))
        const spread = 0.14 + 0.86 * facing
        const opacity = 0.12 + 0.88 * (facing * facing)
        shadowRef.current.style.transform = `scaleX(${spread.toFixed(3)})`
        shadowRef.current.style.opacity = opacity.toFixed(3)
      }

      const settled =
        !p.dragging &&
        Math.abs(p.turn - p.targetTurn) < 0.15 &&
        Math.abs(p.vTurn) < 0.5 &&
        Math.abs(p.tiltX - p.targetTiltX) < 0.05 &&
        Math.abs(p.tiltY - p.targetTiltY) < 0.05 &&
        Math.abs(p.scale - p.targetScale) < 0.002

      if (settled) {
        p.turn = p.targetTurn
        p.vTurn = 0
        p.tiltX = p.targetTiltX
        p.tiltY = p.targetTiltY
        p.scale = p.targetScale
        p.rafId = 0
      } else {
        p.rafId = requestAnimationFrame(tick)
      }
    }

    p.rafId = requestAnimationFrame(tick)
  }

  useEffect(() => {
    return () => {
      if (physRef.current.rafId) cancelAnimationFrame(physRef.current.rafId)
    }
  }, [])

  const onPointerMove = (e) => {
    const el = rootRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const p = physRef.current

    if (p.dragging) {
      const dx = e.clientX - p.startX
      p.moved = Math.max(p.moved, Math.abs(dx))
      if (p.moved > 6) {
        p.turn = p.startTurn + (dx / Math.max(180, rect.width)) * 180
        runSpring()
      }
      return
    }

    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2
    p.targetTiltX = -ny * tiltMax
    p.targetTiltY = nx * tiltMax
    p.targetScale = hoverScale
    el.style.setProperty('--fc-gx', `${(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100).toFixed(1)}%`)
    el.style.setProperty('--fc-gy', `${(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100).toFixed(1)}%`)
    el.style.setProperty('--fc-sheen', '1')
    runSpring()
  }

  const onPointerLeave = () => {
    const p = physRef.current
    if (p.dragging) return
    p.targetTiltX = 0
    p.targetTiltY = 0
    p.targetScale = 1
    rootRef.current?.style.setProperty('--fc-sheen', '0')
    runSpring()
  }

  const onPointerDown = (e) => {
    if (e.target.closest('a, button')) return
    const p = physRef.current
    p.dragging = true
    p.startX = e.clientX
    p.moved = 0
    p.startTurn = p.turn
  }

  const onPointerUp = (e) => {
    const p = physRef.current
    if (!p.dragging) return
    p.dragging = false
    if (p.moved <= 6) {
      const next = !flipped
      setFlipped(next)
      p.targetTurn = next ? 180 : 0
    } else {
      const snapped = Math.round(p.turn / 180) * 180
      const next = ((snapped / 180) % 2 + 2) % 2 === 1
      setFlipped(next)
      p.targetTurn = snapped
    }
    runSpring()
  }

  return (
    <div
      ref={rootRef}
      className={`flip-card ${className}`.trim()}
      style={{ '--fc-radius': `${radius}px`, height, ...style }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          const next = !flipped
          setFlipped(next)
          physRef.current.targetTurn = next ? 180 : 0
          runSpring()
        }
      }}
    >
      <div ref={shadowRef} className="flip-card__shadow" />
      <div ref={rotorRef} className="flip-card__rotor">
        <div className="flip-card__face" aria-hidden={flipped}>
          <div className="flip-card__glare" />
          {front}
        </div>
        <div className="flip-card__face flip-card__face--back" aria-hidden={!flipped}>
          <div className="flip-card__glare" />
          {back}
        </div>
      </div>
    </div>
  )
}
