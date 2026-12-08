import { useEffect, useRef } from 'react'
import './CircularGallery.css'

const VS_SOURCE = `#version 300 es
precision highp float;
in vec2 aPos;
in vec2 aUv;

uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uScale;
uniform float uAngle;
uniform float uWave;
uniform float uWaveTime;
uniform float uVel;
uniform float uFocal;

out vec2 vUv;
out vec2 vLocal;

void main() {
  vUv = vec2(aUv.x, 1.0 - aUv.y);
  vLocal = (aUv - 0.5) * uScale;

  vec2 local = vLocal;
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 rot = vec2(local.x * ca - local.y * sa, local.x * sa + local.y * ca);

  float z = uWave * (sin(aUv.x * 4.0 + uWaveTime) + cos(aUv.y * 2.0 + uWaveTime)) * 0.5 * uVel;
  float depth = uFocal / max(uFocal - z, 1.0);
  vec2 world = uCenter + rot * depth;

  vec2 clip = (world / (uView * 0.5));
  gl_Position = vec4(clip.x, clip.y, 0.0, 1.0);
}
`

const FS_SOURCE = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;

uniform sampler2D uTex;
uniform vec2 uScale;
uniform float uRadius;
uniform float uImageAspect;
uniform float uCardAspect;
uniform float uShadow;
uniform float uIsShadow;
uniform float uGray;
uniform float uDim;
uniform float uFadeEdges;
uniform vec2 uResolution;

out vec4 fragColor;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float smoother(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 halfExt = uScale * 0.5;
  float rad = min(uRadius, min(halfExt.x, halfExt.y));
  float d = roundBox(vLocal, halfExt, rad);

  float edgeFade = 1.0;
  if (uFadeEdges > 0.0) {
    float nx = gl_FragCoord.x / max(uResolution.x, 1.0);
    float left = smoother(clamp(nx / uFadeEdges, 0.0, 1.0));
    float right = smoother(clamp((1.0 - nx) / uFadeEdges, 0.0, 1.0));
    edgeFade = left * right;
  }

  if (uIsShadow > 0.5) {
    float alpha = (1.0 - smoothstep(-10.0, 22.0, d)) * uShadow * edgeFade;
    fragColor = vec4(0.05, 0.08, 0.16, alpha);
    return;
  }

  float aa = max(fwidth(d), 0.75);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask <= 0.001) discard;

  vec2 uv = vUv;
  if (uImageAspect > 0.001 && uCardAspect > 0.001) {
    if (uImageAspect > uCardAspect) {
      float s = uCardAspect / uImageAspect;
      uv.x = (uv.x - 0.5) * s + 0.5;
    } else {
      float s = uImageAspect / uCardAspect;
      uv.y = (uv.y - 0.5) * s + 0.5;
    }
  }

  vec4 tex = texture(uTex, clamp(uv, 0.0, 1.0));
  vec3 col = tex.rgb;
  if (uGray > 0.001) {
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(col, vec3(luma), uGray);
  }
  col *= uDim;

  fragColor = vec4(col, tex.a * mask * edgeFade);
}
`

function compileShader(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Shader error')
  }
  return s
}

function createProgram(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VS_SOURCE)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE)
  const p = gl.createProgram()
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'Program link error')
  }
  return p
}

function createSubdividedQuad(sx = 32, sy = 24) {
  const positions = []
  const uvs = []
  const indices = []
  for (let y = 0; y <= sy; y++) {
    for (let x = 0; x <= sx; x++) {
      const u = x / sx
      const v = y / sy
      positions.push(u - 0.5, v - 0.5)
      uvs.push(u, v)
    }
  }
  const stride = sx + 1
  for (let y = 0; y < sy; y++) {
    for (let x = 0; x < sx; x++) {
      const i = y * stride + x
      indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride)
    }
  }
  return {
    positions: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  }
}

function makePlaceholderCanvas(label = 'Producto', sub = '', accent = '#4f46e5') {
  const c = document.createElement('canvas')
  c.width = 480
  c.height = 600
  const ctx = c.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 480, 600)
  grad.addColorStop(0, '#0f172a')
  grad.addColorStop(0.55, '#1e1b4b')
  grad.addColorStop(1, accent)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 480, 600)

  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.beginPath()
  ctx.arc(240, 230, 105, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 96px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(String(label || 'P').charAt(0).toUpperCase(), 240, 265)

  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.font = '700 32px system-ui, -apple-system, sans-serif'
    ctx.fillText(sub, 240, 420)
  }
  return c
}

function wrapIndex(i, len) {
  return ((i % len) + len) % len
}

export default function CircularGallery({
  items = [],
  bend = 2.6,
  textColor = '#0f172a',
  borderRadius = 0.06,
  scrollSpeed = 2,
  scrollEase = 0.06,
  itemAspect = 0.8,
  gap = 0.24,
  wave = 1,
  fadeEdges = 0.1,
  shadow = 0.24,
  autoScroll = 0.35,
  snap = true,
  accentColor = '#4f46e5',
  onItemClick,
  height = 310,
}) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const labelsRef = useRef([])
  const onItemClickRef = useRef(onItemClick)
  onItemClickRef.current = onItemClick

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas || items.length === 0) return

    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false })
    if (!gl) return

    let program
    try {
      program = createProgram(gl)
    } catch {
      return
    }
    const mesh = createSubdividedQuad(32, 24)

    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)

    const posBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const uvBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf)
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW)
    const aUv = gl.getAttribLocation(program, 'aUv')
    gl.enableVertexAttribArray(aUv)
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0)

    const idxBuf = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)

    const uLoc = {
      uView: gl.getUniformLocation(program, 'uView'),
      uCenter: gl.getUniformLocation(program, 'uCenter'),
      uScale: gl.getUniformLocation(program, 'uScale'),
      uAngle: gl.getUniformLocation(program, 'uAngle'),
      uWave: gl.getUniformLocation(program, 'uWave'),
      uWaveTime: gl.getUniformLocation(program, 'uWaveTime'),
      uVel: gl.getUniformLocation(program, 'uVel'),
      uFocal: gl.getUniformLocation(program, 'uFocal'),
      uTex: gl.getUniformLocation(program, 'uTex'),
      uRadius: gl.getUniformLocation(program, 'uRadius'),
      uImageAspect: gl.getUniformLocation(program, 'uImageAspect'),
      uCardAspect: gl.getUniformLocation(program, 'uCardAspect'),
      uShadow: gl.getUniformLocation(program, 'uShadow'),
      uIsShadow: gl.getUniformLocation(program, 'uIsShadow'),
      uGray: gl.getUniformLocation(program, 'uGray'),
      uDim: gl.getUniformLocation(program, 'uDim'),
      uFadeEdges: gl.getUniformLocation(program, 'uFadeEdges'),
      uResolution: gl.getUniformLocation(program, 'uResolution'),
    }

    const textures = items.map((it) => {
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

      const ph = makePlaceholderCanvas(it.text || it.name, it.priceLabel || '', accentColor)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ph)

      const entry = { tex, aspect: ph.width / ph.height }
      if (it.image) {
        const img = new Image()
        if (!it.image.startsWith('data:')) img.crossOrigin = 'anonymous'
        img.onload = () => {
          gl.bindTexture(gl.TEXTURE_2D, tex)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
          entry.aspect = img.naturalWidth / Math.max(1, img.naturalHeight)
        }
        img.src = it.image
      }
      return entry
    })

    let widthCss = container.clientWidth || 360
    let heightCss = container.clientHeight || height
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      widthCss = container.clientWidth || 360
      heightCss = container.clientHeight || height
      canvas.width = Math.round(widthCss * dpr)
      canvas.height = Math.round(heightCss * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    let scroll = 0
    let target = 0
    let isDragging = false
    let dragStartX = 0
    let dragMoved = 0
    let lastX = 0
    let lastInteraction = performance.now()
    let wheelTimer = 0
    const samples = []

    const getStep = () => {
      const cardH = Math.min(heightCss * 0.62, 210)
      const cardW = cardH * itemAspect
      return cardW * (1 + gap)
    }

    const snapNow = () => {
      if (!snap) return
      const step = getStep()
      target = Math.round(target / step) * step
    }

    const onPointerDown = (e) => {
      isDragging = true
      dragStartX = e.clientX
      lastX = e.clientX
      dragMoved = 0
      samples.length = 0
      samples.push({ x: e.clientX, t: performance.now() })
      lastInteraction = performance.now()
      container.setPointerCapture?.(e.pointerId)
    }

    const onPointerMove = (e) => {
      if (!isDragging) return
      const dx = e.clientX - lastX
      dragMoved = Math.max(dragMoved, Math.abs(e.clientX - dragStartX))
      lastX = e.clientX
      target -= dx * (scrollSpeed / 2)
      const now = performance.now()
      samples.push({ x: e.clientX, t: now })
      if (samples.length > 6) samples.shift()
      lastInteraction = now
    }

    const onPointerUp = (e) => {
      if (!isDragging) return
      isDragging = false
      const now = performance.now()
      if (dragMoved < 6) {
        // Clic directo sobre la tarjeta centrada o cercana
        const rect = container.getBoundingClientRect()
        const clickWorldX = e.clientX - rect.left - widthCss / 2
        const step = getStep()
        const slot = Math.round((scroll + clickWorldX) / step)
        const idx = wrapIndex(slot, items.length)
        onItemClickRef.current?.(items[idx], idx)
      } else {
        const first = samples[0]
        const last = samples[samples.length - 1]
        if (first && last && last.t > first.t) {
          const speed = (last.x - first.x) / (last.t - first.t)
          target -= speed * 140 * (scrollSpeed / 2)
        }
        snapNow()
      }
      lastInteraction = now
    }

    const onWheel = (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      target += delta * 0.45 * (scrollSpeed / 2)
      lastInteraction = performance.now()
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(snapNow, 140)
    }

    container.addEventListener('pointerdown', onPointerDown)
    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerup', onPointerUp)
    container.addEventListener('pointercancel', onPointerUp)
    container.addEventListener('wheel', onWheel, { passive: true })

    let rafId = 0
    let prevNow = performance.now()
    let waveTime = 0

    const render = (now) => {
      rafId = requestAnimationFrame(render)
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000))
      prevNow = now

      if (!isDragging && autoScroll > 0 && now - lastInteraction > 1800) {
        target += autoScroll * 38 * dt
      }

      const prevScroll = scroll
      const easeFactor = 1 - Math.pow(1 - scrollEase, dt * 60)
      scroll += (target - scroll) * easeFactor
      const vel = Math.min(2.2, Math.abs(scroll - prevScroll) / Math.max(1, dt * 280))
      waveTime += dt * (1.8 + vel * 2.5)

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(program)
      gl.bindVertexArray(vao)

      const cardH = Math.min(heightCss * 0.62, 210)
      const cardW = cardH * itemAspect
      const step = cardW * (1 + gap)
      const halfSpan = widthCss * 0.55
      const depth = bend === 0 ? 0 : Math.abs(bend) * 28
      const radiusArc = depth > 0 ? (halfSpan * halfSpan + depth * depth) / (2 * depth) : 999999
      const signBend = bend >= 0 ? 1 : -1

      gl.uniform2f(uLoc.uView, widthCss, heightCss)
      gl.uniform2f(uLoc.uScale, cardW, cardH)
      gl.uniform1f(uLoc.uRadius, Math.min(cardW, cardH) * borderRadius)
      gl.uniform1f(uLoc.uCardAspect, itemAspect)
      gl.uniform1f(uLoc.uWave, wave * 12)
      gl.uniform1f(uLoc.uWaveTime, waveTime)
      gl.uniform1f(uLoc.uVel, vel)
      gl.uniform1f(uLoc.uFocal, heightCss * 1.45)
      gl.uniform1f(uLoc.uFadeEdges, fadeEdges)
      gl.uniform2f(uLoc.uResolution, canvas.width, canvas.height)
      gl.uniform1f(uLoc.uGray, 0)
      gl.uniform1f(uLoc.uDim, 1)

      const centerSlot = Math.round(scroll / step)
      const visibleSlots = Math.ceil(widthCss / step) + 3
      const startSlot = centerSlot - Math.floor(visibleSlots / 2)
      const endSlot = centerSlot + Math.floor(visibleSlots / 2)

      let labelPoolIdx = 0
      for (let slot = startSlot; slot <= endSlot; slot++) {
        const idx = wrapIndex(slot, items.length)
        const x = slot * step - scroll
        let y = 16
        let angle = 0
        if (depth > 0) {
          const clampedX = Math.max(-radiusArc * 0.92, Math.min(radiusArc * 0.92, x))
          const arcDrop = radiusArc - Math.sqrt(Math.max(0, radiusArc * radiusArc - clampedX * clampedX))
          y = 16 - signBend * arcDrop
          angle = -signBend * Math.asin(clampedX / radiusArc)
        }

        const tEntry = textures[idx]
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, tEntry.tex)
        gl.uniform1i(uLoc.uTex, 0)
        gl.uniform1f(uLoc.uImageAspect, tEntry.aspect)

        if (shadow > 0) {
          gl.uniform1f(uLoc.uIsShadow, 1)
          gl.uniform1f(uLoc.uShadow, shadow)
          gl.uniform2f(uLoc.uCenter, x, y - 10)
          gl.uniform1f(uLoc.uAngle, angle)
          gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)
        }

        gl.uniform1f(uLoc.uIsShadow, 0)
        gl.uniform2f(uLoc.uCenter, x, y)
        gl.uniform1f(uLoc.uAngle, angle)
        gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)

        const lbl = labelsRef.current[labelPoolIdx]
        if (lbl) {
          const labelDist = cardH * 0.5 + 18
          const cssX = widthCss / 2 + x + Math.sin(angle) * labelDist
          const cssY = heightCss / 2 - (y - Math.cos(angle) * labelDist)
          lbl.textContent = items[idx].text || items[idx].name || ''
          lbl.style.opacity = '1'
          lbl.style.transform = `translate(${cssX.toFixed(1)}px, ${cssY.toFixed(1)}px) translate(-50%, -50%) rotate(${(-angle).toFixed(4)}rad)`
          labelPoolIdx += 1
        }
      }

      for (let i = labelPoolIdx; i < labelsRef.current.length; i++) {
        if (labelsRef.current[i]) labelsRef.current[i].style.opacity = '0'
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(wheelTimer)
      ro.disconnect()
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerup', onPointerUp)
      container.removeEventListener('pointercancel', onPointerUp)
      container.removeEventListener('wheel', onWheel)
      textures.forEach((t) => gl.deleteTexture(t.tex))
      gl.deleteBuffer(posBuf)
      gl.deleteBuffer(uvBuf)
      gl.deleteBuffer(idxBuf)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    }
  }, [items, bend, borderRadius, scrollSpeed, scrollEase, itemAspect, gap, wave, fadeEdges, shadow, autoScroll, snap, accentColor, height])

  const labelPoolSize = 12
  return (
    <div ref={containerRef} className="circular-gallery" style={{ height }}>
      <canvas ref={canvasRef} />
      <div className="circular-gallery-labels">
        {Array.from({ length: labelPoolSize }).map((_, idx) => (
          <span
            key={idx}
            ref={(el) => {
              labelsRef.current[idx] = el
            }}
            className="circular-gallery-label"
            style={{ color: textColor, fontSize: 13, opacity: 0 }}
          />
        ))}
      </div>
    </div>
  )
}
