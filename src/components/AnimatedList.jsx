import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './AnimatedList.css'

function buildFadeMask(fadeTop, fadeBottom) {
  if (fadeTop <= 0 && fadeBottom <= 0) return 'none'
  const topStop = fadeTop > 0 ? `${fadeTop}px` : '0px'
  const botStop = fadeBottom > 0 ? `calc(100% - ${fadeBottom}px)` : '100%'
  return `linear-gradient(to bottom, ${fadeTop > 0 ? 'transparent 0px,' : ''} #000 ${topStop}, #000 ${botStop}${fadeBottom > 0 ? ', transparent 100%' : ''})`
}

export default function AnimatedList({
  items = [],
  renderItem,
  keyExtractor,
  maxHeight,
  gap = 8,
  radius = 14,
  fadeSize = 36,
  showGradients = true,
  displayScrollbar = true,
  className = '',
  style,
}) {
  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const indicatorRef = useRef(null)
  const itemRefs = useRef([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const [maskStyle, setMaskStyle] = useState('none')

  const animRef = useRef({
    y: 0,
    vy: 0,
    h: 0,
    vh: 0,
    targetY: 0,
    targetH: 0,
    visible: false,
    rafId: 0,
    lastTime: 0,
  })

  // Actualizar visibilidad de ítems (in / above / below) según el scroll
  const updateItemStates = () => {
    const vp = viewportRef.current
    const track = trackRef.current
    if (!vp || !track) return

    const isScrollable = Boolean(maxHeight) && vp.scrollHeight > vp.clientHeight + 2
    if (showGradients && isScrollable) {
      const top = Math.min(fadeSize, vp.scrollTop)
      const remaining = Math.max(0, vp.scrollHeight - vp.clientHeight - vp.scrollTop)
      const bottom = Math.min(fadeSize, remaining)
      setMaskStyle(buildFadeMask(Math.round(top), Math.round(bottom)))
    } else {
      setMaskStyle('none')
    }

    const vpRect = vp.getBoundingClientRect()
    const winH = window.innerHeight || 800
    const boundTop = isScrollable ? vpRect.top : 0
    const boundBottom = isScrollable ? vpRect.bottom : winH

    itemRefs.current.forEach((el) => {
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.height <= 0) return
      const overlap = Math.min(rect.bottom, boundBottom) - Math.max(rect.top, boundTop)
      const ratio = overlap / rect.height
      if (ratio >= 0.25) {
        el.setAttribute('data-state', 'in')
      } else if (rect.top < boundTop) {
        el.setAttribute('data-state', 'above')
      } else {
        el.setAttribute('data-state', 'below')
      }
    })
  }

  useLayoutEffect(() => {
    updateItemStates()
  })

  useEffect(() => {
    const vp = viewportRef.current
    const onScrollOrResize = () => updateItemStates()
    if (vp) vp.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })

    let ro
    if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
      ro = new ResizeObserver(onScrollOrResize)
      ro.observe(trackRef.current)
    }
    return () => {
      if (vp) vp.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
      ro?.disconnect()
    }
  }, [maxHeight, fadeSize, showGradients])

  // Motor de resorte (omega = 30, zeta = 0.78) para el indicador deslizante
  useEffect(() => {
    const state = animRef.current
    const el = activeIndex >= 0 ? itemRefs.current[activeIndex] : null

    if (!el || !indicatorRef.current) {
      state.visible = false
      if (indicatorRef.current) indicatorRef.current.style.opacity = '0'
      return
    }

    const firstSnap = !state.visible
    state.targetY = el.offsetTop
    state.targetH = el.offsetHeight
    state.visible = true

    if (firstSnap) {
      state.y = state.targetY
      state.h = state.targetH
      state.vy = 0
      state.vh = 0
    }

    indicatorRef.current.style.opacity = '1'

    if (state.rafId) return

    const omega = 30
    const zeta = 0.78
    state.lastTime = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - state.lastTime) / 1000))
      state.lastTime = now
      const steps = Math.max(1, Math.ceil(dt / (1 / 240)))
      const hStep = dt / steps

      for (let i = 0; i < steps; i++) {
        const ay = -2 * zeta * omega * state.vy - omega * omega * (state.y - state.targetY)
        state.vy += ay * hStep
        state.y += state.vy * hStep

        const ah = -2 * zeta * omega * state.vh - omega * omega * (state.h - state.targetH)
        state.vh += ah * hStep
        state.h += state.vh * hStep
      }

      if (indicatorRef.current) {
        indicatorRef.current.style.transform = `translate3d(0, ${state.y.toFixed(2)}px, 0)`
        indicatorRef.current.style.height = `${Math.max(0, state.h).toFixed(2)}px`
      }

      const settled =
        Math.abs(state.y - state.targetY) < 0.15 &&
        Math.abs(state.vy) < 0.4 &&
        Math.abs(state.h - state.targetH) < 0.15 &&
        Math.abs(state.vh) < 0.4

      if (settled) {
        if (indicatorRef.current) {
          indicatorRef.current.style.transform = `translate3d(0, ${state.targetY}px, 0)`
          indicatorRef.current.style.height = `${state.targetH}px`
        }
        state.rafId = 0
      } else {
        state.rafId = requestAnimationFrame(tick)
      }
    }

    state.rafId = requestAnimationFrame(tick)
  }, [activeIndex, items.length])

  useEffect(() => {
    return () => {
      if (animRef.current.rafId) cancelAnimationFrame(animRef.current.rafId)
    }
  }, [])

  return (
    <div
      className={`animated-list ${className}`.trim()}
      style={{
        '--al-gap': `${gap}px`,
        '--al-radius': `${radius}px`,
        ...style,
      }}
      onMouseLeave={() => setActiveIndex(-1)}
    >
      <div
        ref={viewportRef}
        className={`animated-list__viewport ${displayScrollbar ? '' : 'animated-list__viewport--bare'}`.trim()}
        style={{
          maxHeight: maxHeight || undefined,
          maskImage: maskStyle,
          WebkitMaskImage: maskStyle,
        }}
      >
        <div ref={trackRef} className="animated-list__track">
          <div ref={indicatorRef} className="animated-list__indicator" style={{ opacity: 0 }} />
          {items.map((item, idx) => {
            const key = keyExtractor ? keyExtractor(item, idx) : item?.id ?? idx
            return (
              <div
                key={key}
                ref={(el) => {
                  itemRefs.current[idx] = el
                }}
                className="animated-list__item"
                data-state="in"
                style={{ transitionDelay: `${Math.min(idx, 8) * 28}ms` }}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
              >
                {renderItem(item, idx, activeIndex === idx)}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
