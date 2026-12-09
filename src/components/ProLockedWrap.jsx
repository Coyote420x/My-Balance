import { useEffect, useState } from 'react'

/**
 * Envuelve funciones exclusivas de Pro cuando el usuario está en Plan Básico:
 * - Aplica escala de grises
 * - Dispara un reflejo luminoso periódico sobre el elemento
 * - Al tocarlo, abre el selector de Planes
 */
export default function ProLockedWrap({
  locked = false,
  onLockedClick,
  children,
  style,
  className = '',
  inline = false,
}) {
  const [shining, setShining] = useState(false)

  useEffect(() => {
    if (!locked) {
      setShining(false)
      return
    }
    const triggerSweep = () => {
      setShining(true)
      setTimeout(() => setShining(false), 950)
    }
    const initialTimer = setTimeout(triggerSweep, 700)
    const interval = setInterval(triggerSweep, 3800)
    return () => {
      clearTimeout(initialTimer)
      clearInterval(interval)
    }
  }, [locked])

  if (!locked) return children

  const Tag = inline ? 'span' : 'div'
  return (
    <Tag
      className={`pro-locked ${shining ? 'pro-locked--shine' : ''} ${className}`.trim()}
      style={style}
      onClickCapture={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onLockedClick?.()
      }}
    >
      {children}
    </Tag>
  )
}
