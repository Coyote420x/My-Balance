import { useEffect, useRef } from 'react'
import './CircularText.css'

export default function CircularText({
  text = 'MY BALANCE • FINANZAS Y PRODUCCIÓN • ',
  spinDuration = 18,
  hoverDuration = 5,
  size = 360,
  fontSize = 14,
  color = '#0b0d09',
  className = '',
  style,
}) {
  const ringRef = useRef(null)
  const hoveredRef = useRef(false)
  const letters = Array.from(text)

  useEffect(() => {
    const el = ringRef.current
    if (!el) return undefined

    let rafId = 0
    let visible = true
    let angle = 0
    let last = performance.now()
    const baseSpeed = 360 / Math.max(1, spinDuration)
    const fastSpeed = 360 / Math.max(1, hoverDuration)
    let currentSpeed = baseSpeed

    const tick = (now) => {
      if (!visible || document.hidden) {
        rafId = 0
        return
      }
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now

      const targetSpeed = hoveredRef.current ? fastSpeed : baseSpeed
      currentSpeed += (targetSpeed - currentSpeed) * 0.1
      const boost = typeof window !== 'undefined' ? (window.__mblScrollBoost || 1) : 1
      angle = (angle + currentSpeed * boost * dt) % 360
      el.style.transform = `rotate(${angle.toFixed(2)}deg)`
    }

    const wake = () => {
      if (!rafId && visible && !document.hidden) {
        last = performance.now()
        rafId = requestAnimationFrame(tick)
      }
    }

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting)
              if (visible) wake()
            },
            { threshold: 0.01 }
          )
        : null
    observer?.observe(el)

    const onVisibility = () => {
      if (!document.hidden && visible) wake()
    }
    document.addEventListener('visibilitychange', onVisibility)

    wake()
    return () => {
      cancelAnimationFrame(rafId)
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [spinDuration, hoverDuration])

  return (
    <div
      ref={ringRef}
      className={`circular-text ${className}`.trim()}
      onMouseEnter={() => {
        hoveredRef.current = true
      }}
      onMouseLeave={() => {
        hoveredRef.current = false
      }}
      style={{
        width: size,
        height: size,
        color,
        '--ct-font-size': `${fontSize}px`,
        ...style,
      }}
      aria-hidden="true"
    >
      {letters.map((letter, i) => {
        const deg = (360 / letters.length) * i
        return (
          <span
            key={i}
            style={{
              transform: `rotate(${deg}deg)`,
            }}
          >
            {letter}
          </span>
        )
      })}
    </div>
  )
}
