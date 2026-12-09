import { useEffect, useRef, useState } from 'react'
import './CircularGallery.css'
import FlipCard from './FlipCard'

function wrapIndex(i, len) {
  return ((i % len) + len) % len
}

export default function CircularGallery({
  items = [],
  bend = 2.4,
  scrollSpeed = 1.15,
  scrollEase = 0.08,
  gap = 22,
  snap = true,
  autoScroll = 0,
}) {
  const containerRef = useRef(null)
  const slotRefs = useRef({})
  const [dims, setDims] = useState({ w: 390, h: 460 })
  const [flippedSlots, setFlippedSlots] = useState({})
  const [centerSlotState, setCenterSlotState] = useState(0)

  const stateRef = useRef({
    scroll: 0,
    target: 0,
    isDragging: false,
    startX: 0,
    lastX: 0,
    moved: 0,
    samples: [],
    lastInteraction: 0,
  })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      setDims({
        w: el.clientWidth || window.innerWidth || 390,
        h: el.clientHeight || 460,
      })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('resize', update, { passive: true })
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  const isMobile = dims.w < 540
  const cardW = isMobile
    ? Math.round(Math.min(278, Math.max(210, dims.w * 0.65)))
    : Math.round(Math.min(430, Math.max(310, dims.w * 0.36)))
  const cardH = Math.round(cardW * (isMobile ? 1.34 : 1.26))
  const effectiveGap = isMobile ? Math.max(gap, 36) : Math.max(gap, 28)
  const step = cardW + effectiveGap
  const visibleSlotsCount = Math.max(5, Math.ceil(dims.w / step) + 4)
  const halfVisible = Math.floor(visibleSlotsCount / 2)

  useEffect(() => {
    const el = containerRef.current
    if (!el || items.length === 0) return

    let wheelTimer = 0
    let rafId = 0
    let prevNow = performance.now()

    const snapNow = () => {
      if (!snap) return
      stateRef.current.target = Math.round(stateRef.current.target / step) * step
    }

    const onPointerDown = (e) => {
      if (e.target.closest('a, button')) return
      const s = stateRef.current
      s.isDragging = true
      s.startX = e.clientX
      s.lastX = e.clientX
      s.moved = 0
      s.samples = [{ x: e.clientX, t: performance.now() }]
      s.lastInteraction = performance.now()
    }

    const onPointerMove = (e) => {
      const s = stateRef.current
      if (!s.isDragging) return
      const dx = e.clientX - s.lastX
      s.moved = Math.max(s.moved, Math.abs(e.clientX - s.startX))
      s.lastX = e.clientX
      s.target -= dx * scrollSpeed
      const now = performance.now()
      s.samples.push({ x: e.clientX, t: now })
      if (s.samples.length > 6) s.samples.shift()
      s.lastInteraction = now
    }

    const onPointerUp = (e) => {
      const s = stateRef.current
      if (!s.isDragging) return
      s.isDragging = false
      const now = performance.now()
      if (s.moved <= 7) {
        const slotEl = e.target.closest('[data-cg-slot]')
        if (slotEl) {
          const slotKey = slotEl.getAttribute('data-cg-slot')
          const slotNum = Number(slotEl.getAttribute('data-cg-num'))
          // Si toca una tarjeta lateral, primero la centra; si toca la central, la voltea
          const curCenter = Math.round(s.scroll / step)
          if (Math.abs(slotNum - curCenter) >= 1) {
            s.target = slotNum * step
          } else {
            setFlippedSlots((prev) => ({ ...prev, [slotKey]: !prev[slotKey] }))
          }
        }
      } else {
        const first = s.samples[0]
        const last = s.samples[s.samples.length - 1]
        if (first && last && last.t > first.t) {
          const speed = (last.x - first.x) / (last.t - first.t)
          s.target -= speed * 160 * scrollSpeed
        }
        snapNow()
      }
      s.lastInteraction = now
    }

    const onWheel = (e) => {
      const s = stateRef.current
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      s.target += delta * 0.55 * scrollSpeed
      s.lastInteraction = performance.now()
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(snapNow, 140)
    }

    el.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    el.addEventListener('wheel', onWheel, { passive: true })

    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000))
      prevNow = now

      const s = stateRef.current
      if (!s.isDragging && autoScroll > 0 && now - s.lastInteraction > 2200) {
        s.target += autoScroll * 36 * dt
      }

      const ease = 1 - Math.pow(1 - scrollEase, dt * 60)
      s.scroll += (s.target - s.scroll) * ease

      const curCenter = Math.round(s.scroll / step)
      setCenterSlotState((prev) => (prev === curCenter ? prev : curCenter))

      const halfSpan = isMobile ? Math.max(dims.w * 0.95, 340) : dims.w * 0.58
      const depth = bend === 0 ? 0 : Math.abs(bend) * (isMobile ? 11 : 22)
      const radiusArc = depth > 0 ? (halfSpan * halfSpan + depth * depth) / (2 * depth) : 999999
      const signBend = bend >= 0 ? 1 : -1

      for (let offset = -halfVisible; offset <= halfVisible; offset++) {
        const slotNum = curCenter + offset
        const slotEl = slotRefs.current[slotNum]
        if (!slotEl) continue

        const x = slotNum * step - s.scroll
        let y = 0
        let angle = 0
        if (depth > 0) {
          const clampedX = Math.max(-radiusArc * 0.9, Math.min(radiusArc * 0.9, x))
          const arcDrop = radiusArc - Math.sqrt(Math.max(0, radiusArc * radiusArc - clampedX * clampedX))
          y = signBend * arcDrop
          angle = signBend * (Math.asin(clampedX / radiusArc) * (180 / Math.PI))
        }

        const distNorm = Math.min(1.5, Math.abs(x) / Math.max(1, step))
        const scale = Math.max(0.84, 1 - distNorm * 0.08)
        slotEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(3)})`
        slotEl.style.zIndex = String(100 - Math.round(distNorm * 10))
      }
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(wheelTimer)
      el.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      el.removeEventListener('wheel', onWheel)
    }
  }, [items.length, step, dims.w, bend, scrollSpeed, scrollEase, autoScroll, snap, halfVisible, isMobile])

  if (items.length === 0) return null

  const slots = []
  for (let offset = -halfVisible; offset <= halfVisible; offset++) {
    slots.push(centerSlotState + offset)
  }

  return (
    <div
      ref={containerRef}
      className="circular-gallery"
      style={{
        height: cardH + (isMobile ? 96 : 120),
        width: '100%',
      }}
    >
      {slots.map((slotNum) => {
        const idx = wrapIndex(slotNum, items.length)
        const item = items[idx]
        const slotKey = `${slotNum}_${item.id}`
        return (
          <div
            key={slotNum}
            ref={(el) => {
              if (el) slotRefs.current[slotNum] = el
              else delete slotRefs.current[slotNum]
            }}
            data-cg-slot={slotKey}
            data-cg-num={slotNum}
            style={{
              position: 'absolute',
              left: '50%',
              top: isMobile ? 26 : 36,
              width: cardW,
              height: cardH,
              marginLeft: -cardW / 2,
              willChange: 'transform',
            }}
          >
            <FlipCard
              front={item.front}
              back={item.back}
              flipped={Boolean(flippedSlots[slotKey])}
              draggable={false}
              width={cardW}
              height={cardH}
              radius={20}
              tiltMax={8}
            />
          </div>
        )
      })}
    </div>
  )
}
