import { useEffect, useRef } from 'react'
import { initGhostFibers } from '../lib/ghostFibers'

export default function GhostFibersBg() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const cleanup = initGhostFibers(canvas)
    return () => {
      if (typeof cleanup === 'function') cleanup()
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
        opacity: 0.85,
      }}
    />
  )
}
