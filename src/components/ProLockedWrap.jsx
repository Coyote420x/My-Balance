import { useEffect, useRef, useState } from 'react'

/**
 * Envuelve funciones exclusivas de Pro / Premium:
 * - Si locked=true: aplica escala de grises + efecto Reflective Card (biselado metálico,
 *   destello siguiendo al puntero/toque, inclinación 3D sutil y barrido periódico) + abre Planes al tocar.
 * - Si locked=false y reflectiveWhenUnlocked=true: conserva el acabado Reflective Card en color.
 */
export default function ProLockedWrap({
  locked = false,
  reflectiveWhenUnlocked = false,
  onLockedClick,
  children,
  style,
  className = '',
  inline = false,
}) {
  const [shining, setShining] = useState(false)
  const hostRef = useRef(null)

  const active = locked || reflectiveWhenUnlocked

  useEffect(() => {
    if (!active) {
      setShining(false)
      return
    }
    let resetTimer = 0
    const triggerSweep = () => {
      setShining(true)
      window.clearTimeout(resetTimer)
      resetTimer = window.setTimeout(() => setShining(false), 2250)
    }
    const initialTimer = window.setTimeout(triggerSweep, 750)
    const interval = window.setInterval(triggerSweep, 5400)
    return () => {
      window.clearTimeout(initialTimer)
      window.clearTimeout(resetTimer)
      window.clearInterval(interval)
    }
  }, [active])

  if (!active) return children

  const updatePointer = (clientX, clientY) => {
    const el = hostRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    const rx = (0.5 - py) * 7
    const ry = (px - 0.5) * 9
    el.style.setProperty('--rfx-x', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--rfx-y', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--rfx-rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--rfx-ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--rfx-glare', '1')
  }

  const resetPointer = () => {
    const el = hostRef.current
    if (!el) return
    el.style.setProperty('--rfx-rx', '0deg')
    el.style.setProperty('--rfx-ry', '0deg')
    el.style.setProperty('--rfx-glare', '0')
  }

  const Tag = inline ? 'span' : 'div'
  const classes = [
    'reflective-fx',
    inline ? 'reflective-fx--inline' : '',
    locked ? 'pro-locked' : 'reflective-fx--unlocked',
    shining ? 'pro-locked--shine' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag
      ref={hostRef}
      className={classes}
      style={style}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onPointerCancel={resetPointer}
      onClickCapture={
        locked
          ? (e) => {
              e.preventDefault()
              e.stopPropagation()
              onLockedClick?.()
            }
          : undefined
      }
    >
      {children}
    </Tag>
  )
}
