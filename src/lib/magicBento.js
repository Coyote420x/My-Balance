const BENTO_SELECTOR = '.kpi-card, .card:not(:has(.animated-list)), .color-row, .btn-primary, .btn-outline, .chip-option, .preset-theme-card, .exec-chart-btn'
const TILT_SELECTOR = '.kpi-card, .color-row, .btn-primary, .btn-outline, .chip-option, .preset-theme-card, .exec-chart-btn'
const SPOTLIGHT_RADIUS = 260

let initialized = false

export function initMagicBento() {
  if (initialized || typeof window === 'undefined') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  initialized = true

  let pointerX = -9999
  let pointerY = -9999
  let hasPointer = false
  let rafId = 0
  const activeStates = new Map() // el -> { rx, ry, tx, ty, press, hot, near }
  const waves = [] // { x, y, start, duration }

  const ensureState = (el) => {
    let s = activeStates.get(el)
    if (!s) {
      s = { rx: 0, ry: 0, tx: 0, ty: 0, press: 1, targetPress: 1 }
      activeStates.set(el, s)
    }
    return s
  }

  const scheduleTick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick)
  }

  const onPointerMove = (e) => {
    pointerX = e.clientX
    pointerY = e.clientY
    hasPointer = true
    scheduleTick()
  }

  const onPointerLeave = () => {
    hasPointer = false
    scheduleTick()
  }

  const onPointerDown = (e) => {
    const target = e.target?.closest?.(BENTO_SELECTOR)
    if (target) {
      const s = ensureState(target)
      s.targetPress = 0.975
    }
    waves.push({
      x: e.clientX,
      y: e.clientY,
      start: performance.now(),
      duration: 720,
    })
    if (waves.length > 4) waves.shift()
    scheduleTick()
  }

  const onPointerUp = () => {
    activeStates.forEach((s) => {
      s.targetPress = 1
    })
    scheduleTick()
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('mouseleave', onPointerLeave, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('pointercancel', onPointerUp, { passive: true })

  let lastNow = performance.now()

  function tick(now) {
    rafId = 0
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
    lastNow = now
    const lerp = 1 - Math.exp(-dt * 16)

    // Limpiar ondas expiradas
    for (let i = waves.length - 1; i >= 0; i--) {
      if (now - waves[i].start >= waves[i].duration) {
        waves.splice(i, 1)
      }
    }

    const latestWave = waves[waves.length - 1]
    const waveProgress = latestWave
      ? Math.min(1, (now - latestWave.start) / latestWave.duration)
      : 0
    const waveRadius = latestWave ? 380 * (1 - Math.pow(1 - waveProgress, 2.2)) : 0
    const waveAlpha = latestWave ? 0.55 * (1 - waveProgress) : 0

    const els = document.querySelectorAll(BENTO_SELECTOR)
    let needsMoreFrames = waves.length > 0

    els.forEach((el) => {
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      // Ignorar elementos fuera de pantalla
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return

      const st = ensureState(el)

      let near = 0
      let hot = 0
      let relX = rect.width / 2
      let relY = rect.height / 2

      if (hasPointer) {
        relX = pointerX - rect.left
        relY = pointerY - rect.top
        const clampedX = Math.max(rect.left, Math.min(rect.right, pointerX))
        const clampedY = Math.max(rect.top, Math.min(rect.bottom, pointerY))
        const dist = Math.hypot(pointerX - clampedX, pointerY - clampedY)
        if (dist < SPOTLIGHT_RADIUS) {
          near = Math.max(0, 1 - dist / SPOTLIGHT_RADIUS)
        }
        if (
          pointerX >= rect.left &&
          pointerX <= rect.right &&
          pointerY >= rect.top &&
          pointerY <= rect.bottom
        ) {
          hot = 1
          near = 1
        }
      }

      if (near > 0 || latestWave) {
        el.style.setProperty('--mb-x', `${relX.toFixed(1)}px`)
        el.style.setProperty('--mb-y', `${relY.toFixed(1)}px`)
      }
      el.style.setProperty('--mb-near', near.toFixed(3))
      el.style.setProperty('--mb-hot', hot.toFixed(3))

      if (latestWave) {
        el.style.setProperty('--mb-wx', `${(latestWave.x - rect.left).toFixed(1)}px`)
        el.style.setProperty('--mb-wy', `${(latestWave.y - rect.top).toFixed(1)}px`)
        el.style.setProperty('--mb-wr', `${waveRadius.toFixed(1)}px`)
        el.style.setProperty('--mb-wa', waveAlpha.toFixed(3))
      } else {
        el.style.setProperty('--mb-wa', '0')
      }

      // Tilt 3D y magnetismo sutil solo en tarjetas interactivas y botones
      if (el.matches(TILT_SELECTOR)) {
        let targetRx = 0
        let targetRy = 0
        let targetTx = 0
        let targetTy = 0

        if (hot === 1 && rect.width < 950) {
          const nx = (relX / rect.width - 0.5) * 2
          const ny = (relY / rect.height - 0.5) * 2
          const isChart = el.classList.contains('exec-chart-btn')
          const maxTilt = el.classList.contains('btn') ? 5 : isChart ? 2.2 : 3.8
          const maxMag = el.classList.contains('btn') ? 2.5 : isChart ? 1.5 : 3
          targetRx = -ny * maxTilt
          targetRy = nx * maxTilt
          targetTx = nx * maxMag
          targetTy = ny * maxMag
        }

        st.rx += (targetRx - st.rx) * lerp
        st.ry += (targetRy - st.ry) * lerp
        st.tx += (targetTx - st.tx) * lerp
        st.ty += (targetTy - st.ty) * lerp
        st.press += (st.targetPress - st.press) * Math.min(1, lerp * 1.8)

        const activeMotion =
          Math.abs(st.rx) > 0.02 ||
          Math.abs(st.ry) > 0.02 ||
          Math.abs(st.tx) > 0.02 ||
          Math.abs(st.ty) > 0.02 ||
          Math.abs(1 - st.press) > 0.002

        if (activeMotion || hot === 1) {
          el.style.setProperty('--mb-rx', `${st.rx.toFixed(2)}deg`)
          el.style.setProperty('--mb-ry', `${st.ry.toFixed(2)}deg`)
          el.style.setProperty('--mb-tx', `${st.tx.toFixed(2)}px`)
          el.style.setProperty('--mb-ty', `${st.ty.toFixed(2)}px`)
          el.style.setProperty('--mb-press', st.press.toFixed(4))
          if (activeMotion) needsMoreFrames = true
        }
      }
    })

    if (needsMoreFrames) scheduleTick()
  }
}
