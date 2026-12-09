import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import './ReflectiveCard.css'

const THEMES = {
  dark: {
    '--rc-base': '#0d1915',
    '--rc-shadow': '0 22px 44px -18px rgba(0, 0, 0, 0.72), 0 6px 18px -8px rgba(14, 181, 125, 0.22)',
    '--rc-ink': '#f4f4f5',
    '--rc-muted': 'rgba(244, 244, 245, 0.68)',
    '--rc-rim': 'rgba(14, 181, 125, 0.28)',
    '--rc-rim-highlight': 'rgba(255, 255, 255, 0.24)',
  },
  light: {
    '--rc-base': '#e9f7f2',
    '--rc-shadow': '0 20px 42px -20px rgba(6, 78, 59, 0.28), 0 6px 16px -10px rgba(14, 181, 125, 0.18)',
    '--rc-ink': '#101820',
    '--rc-muted': 'rgba(16, 24, 32, 0.65)',
    '--rc-rim': 'rgba(14, 181, 125, 0.26)',
    '--rc-rim-highlight': 'rgba(255, 255, 255, 0.85)',
  },
}

const VIEW_DISTANCE = 900
const INTRO_MS = 1200

const VERTEX = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const PLATE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uSize;
uniform float uRadius;
uniform float uScale;
uniform mat3 uRotate;
uniform float uBlur;
uniform float uRough;
uniform float uMetal;
uniform vec3 uTint;
uniform float uWarp;
uniform float uWarpScale;
uniform float uShine;
uniform float uBevel;
uniform float uGlare;
uniform vec2 uPointer;
uniform float uTheme;

const float VIEW = ${VIEW_DISTANCE.toFixed(1)};
const vec2 SWEEP = vec2(0.5, 0.86);

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

vec3 gradientNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = hash2(i);
  vec2 gb = hash2(i + vec2(1.0, 0.0));
  vec2 gc = hash2(i + vec2(0.0, 1.0));
  vec2 gd = hash2(i + vec2(1.0, 1.0));
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  float k = va - vb - vc + vd;
  float value = va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k;
  vec2 slope = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * k + vec2(vb, vc) - va);
  return vec3(value, slope);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float erf(float x) {
  float x2 = x * x;
  return sign(x) * sqrt(1.0 - exp(-x2 * (1.2732395 + 0.147 * x2) / (1.0 + 0.147 * x2)));
}

float band(float x, float halfWidth, float sigma) {
  float s = 1.4142136 * max(sigma, 0.0001);
  return 0.5 * (erf((x + halfWidth) / s) - erf((x - halfWidth) / s));
}

float strip(vec2 q, vec2 center, vec2 dir, float halfWidth, vec2 sigma) {
  vec2 normal = vec2(-dir.y, dir.x);
  return band(dot(q - center, normal), halfWidth, length(sigma * normal));
}

float softbox(vec2 q, vec2 sigma) {
  float key = strip(q, vec2(-0.1, -0.16), normalize(SWEEP), 0.022, sigma + 0.018);
  float top = band(q.y + 0.6, 0.12, sigma.y + 0.05);
  float side = band(q.x - 0.46, 0.05, sigma.x + 0.05);
  return key + top * 0.8 + side * 0.35;
}

float room(vec2 q, vec2 sigma) {
  float fall = smoothstep(-0.55, 0.5, q.y);
  float flag = strip(q, vec2(0.24, -0.02), normalize(SWEEP), 0.09, sigma + 0.08);
  return mix(0.85, 0.12, fall) * (1.0 - 0.6 * flag);
}

void main() {
  vec2 p = vec2(vUv.x - 0.5, 0.5 - vUv.y) * uSize;
  vec2 halfSize = uSize * 0.5;
  float r = min(uRadius, min(halfSize.x, halfSize.y));
  vec2 corner = abs(p) - halfSize + r;
  vec2 side = vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0);
  float d;
  vec2 outward;
  if (corner.x > 0.0 && corner.y > 0.0) {
    d = length(corner) - r;
    outward = normalize(corner) * side;
  } else if (corner.x > corner.y) {
    d = corner.x - r;
    outward = vec2(side.x, 0.0);
  } else {
    d = corner.y - r;
    outward = vec2(0.0, side.y);
  }
  float coverage = clamp(0.5 - d * uScale, 0.0, 1.0);

  float chamferWidth = min(uBevel, max(r, 1.0));
  float chamfer = chamferWidth > 0.01 ? 1.0 - smoothstep(0.0, chamferWidth, -d) : 0.0;
  vec2 slope = outward * chamfer;

  vec2 wp = p / (220.0 * uWarpScale);
  vec3 w1 = gradientNoise(wp);
  vec3 w2 = gradientNoise(wp * 2.07 + 13.7);
  vec2 ripple = (w1.yz + w2.yz * 0.5) * uWarp;
  slope += ripple * 0.008;

  float grain = valueNoise(vec2(p.x * 0.008, p.y * 0.55)) * 0.45 + valueNoise(vec2(p.x * 0.019 + 3.7, p.y * 0.23)) * 0.35 + valueNoise(vec2(p.x * 0.004 + 9.2, p.y * 0.09)) * 0.2;
  float brush = uRough * uRough;
  slope.y += (grain - 0.5) * brush * 0.004;

  vec3 normal = uRotate * normalize(vec3(slope, 1.0));
  vec3 position = uRotate * vec3(p, 0.0);
  vec3 view = normalize(position - vec3(0.0, 0.0, VIEW));
  vec3 bounce = reflect(view, normal);
  vec2 q = bounce.xy / max(bounce.z, 0.2);

  vec2 footprint = fwidth(q);
  vec2 sigma = sqrt(vec2(uBlur / VIEW) * vec2(uBlur / VIEW) + footprint * footprint * 0.5);
  sigma += vec2(0.004, 0.05) * uRough;

  vec3 scene = vec3(room(q, sigma));
  scene *= 1.0 + (grain - 0.5) * brush * 0.3;

  vec2 toPointer = (uPointer - p) / (120.0 + uBlur * 4.0);
  vec2 spread = toPointer * vec2(1.0, 1.0 / (1.0 + 2.5 * uRough));
  float reach = dot(spread, spread);
  float glint = max(1.0 + 3.0 * dot(slope, toPointer), 0.0);
  float glare = (exp(-reach * 1.6) + exp(-reach * 0.35) * 0.15) * glint * uGlare * (1.0 + 0.8 * (grain - 0.5) * brush);
  float highlight = (softbox(q, sigma) * uShine + glare) * mix(0.4, 1.0, uMetal);

  vec3 dark = vec3(0.015, 0.035, 0.028) + uTint * (scene * 0.14 * uMetal + highlight * 0.42);
  vec3 light = mix(vec3(0.94, 0.98, 0.96), uTint, 0.16) * (0.94 - 0.12 * uMetal * (1.0 - clamp(scene, 0.0, 1.0))) + uTint * highlight * 0.26;
  vec3 color = mix(dark, light, uTheme);
  color = min(color, 0.85) + 0.15 * (1.0 - exp(-max(color - 0.85, 0.0) / 0.15));
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

  color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  color = clamp(color, 0.0, 1.0);
  fragColor = vec4(color * coverage, coverage);
}`

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const toPx = (value) => (typeof value === 'number' ? `${value}px` : value)

const parseColor = (value) => {
  const text = String(value || '').trim()
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].replace(/./g, (d) => d + d) : hex[1]
    return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16) / 255)
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text)
  if (rgb) return [rgb[1], rgb[2], rgb[3]].map((ch) => clamp(parseFloat(ch) / 255, 0, 1))
  return [1, 1, 1]
}

const compile = (gl, type, source) => {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

const link = (gl, fragmentSource) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = vertex && fragment ? gl.createProgram() : null
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    return null
  }
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.bindAttribLocation(program, 0, 'aPosition')
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  const uniforms = {}
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
  for (let index = 0; index < count; index++) {
    const info = gl.getActiveUniform(program, index)
    if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name)
  }
  return { program, uniforms }
}

const createRenderer = (canvas) => {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'default',
  })
  if (!gl) return null
  const plateProgram = link(gl, PLATE)
  if (!plateProgram) return null

  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.disable(gl.BLEND)
  gl.disable(gl.DEPTH_TEST)

  const rotation = new Float32Array(9)

  const renderPlate = ({ width, height, rotateX, rotateY, glare, pointerX, pointerY, settings }) => {
    const cx = Math.cos(rotateX)
    const sx = Math.sin(rotateX)
    const cy = Math.cos(rotateY)
    const sy = Math.sin(rotateY)
    rotation.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy])

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.useProgram(plateProgram.program)

    const u = plateProgram.uniforms
    gl.uniform2f(u.uSize, width, height)
    gl.uniform1f(u.uRadius, settings.radius)
    gl.uniform1f(u.uScale, canvas.width / Math.max(1, width))
    gl.uniformMatrix3fv(u.uRotate, false, rotation)
    gl.uniform1f(u.uBlur, settings.blurStrength)
    gl.uniform1f(u.uRough, settings.roughness)
    gl.uniform1f(u.uMetal, settings.metalness)
    gl.uniform3fv(u.uTint, settings.tint)
    gl.uniform1f(u.uWarp, settings.warp)
    gl.uniform1f(u.uWarpScale, settings.warpScale)
    gl.uniform1f(u.uShine, settings.shine)
    gl.uniform1f(u.uBevel, settings.bevel)
    gl.uniform1f(u.uGlare, glare)
    gl.uniform2f(u.uPointer, pointerX, pointerY)
    gl.uniform1f(u.uTheme, settings.theme)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const dispose = () => {
    if (gl.isContextLost()) return
    gl.deleteBuffer(buffer)
    gl.deleteVertexArray(vao)
    gl.deleteProgram(plateProgram.program)
  }

  return { renderPlate, dispose }
}

function ReflectiveCard({
  children,
  theme = 'dark',
  tint = '#0EB57D',
  metalness = 0.88,
  roughness = 0.28,
  blurStrength = 6,
  warp = 0.55,
  warpScale = 1,
  shine = 1.15,
  bevel = 3,
  glare = 0.6,
  enableTilt = true,
  tiltStrength = 7,
  intro = true,
  width = '100%',
  height = 'auto',
  radius = 20,
  className = '',
  style,
}) {
  const rootRef = useRef(null)
  const bodyRef = useRef(null)
  const canvasRef = useRef(null)
  const wakeRef = useRef(null)
  const [generation, setGeneration] = useState(0)

  const palette = theme === 'light' ? 'light' : 'dark'
  const settings = {
    tint: parseColor(tint).map((ch) => Math.pow(ch, 2.2)),
    metalness: clamp(metalness, 0, 1),
    roughness: clamp(roughness, 0, 1),
    blurStrength: clamp(blurStrength, 0, 40),
    warp: clamp(warp, 0, 2),
    warpScale: clamp(warpScale, 0.2, 4),
    shine: clamp(shine, 0, 3),
    bevel: clamp(bevel, 0, 16),
    glare: clamp(glare, 0, 1),
    enableTilt,
    tiltStrength: clamp(tiltStrength, 0, 30),
    radius: Math.max(0, radius),
    theme: palette === 'light' ? 1 : 0,
    intro,
  }
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  useEffect(() => {
    wakeRef.current?.()
  })

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || !settingsRef.current.intro) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    root.style.setProperty('--rc-presence', '0')
    root.style.setProperty('--rc-lift', '12px')
  }, [])

  useEffect(() => {
    const root = rootRef.current
    const body = bodyRef.current
    const canvas = canvasRef.current
    if (!root || !body || !canvas) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const renderer = createRenderer(canvas)
    const x = { p: 0, v: 0, target: 0 }
    const y = { p: 0, v: 0, target: 0 }
    const light = { p: 0, target: 0 }
    const pointer = { x: 0, y: 0 }
    const size = { width: body.offsetWidth, height: body.offsetHeight, scale: 1 }
    let presence = 1
    let presenceStart = 0
    let slowUntil = 0
    let touchId = null
    let raf = 0
    let last = 0
    let visible = true
    let pageVisible = document.visibilityState !== 'hidden'
    let lost = false
    let resizePending = false

    const write = () => {
      const { enableTilt: tiltOn, tiltStrength: strength } = settingsRef.current
      const angle = tiltOn && !reduced ? strength : 0
      const elStyle = root.style
      elStyle.setProperty('--rc-rotate-x', `${(y.p * angle).toFixed(3)}deg`)
      elStyle.setProperty('--rc-rotate-y', `${(-x.p * angle).toFixed(3)}deg`)
      const eased = 1 - Math.pow(1 - presence, 3)
      elStyle.setProperty('--rc-presence', eased.toFixed(4))
      elStyle.setProperty('--rc-lift', `${((1 - eased) * 12).toFixed(2)}px`)
    }

    const applyResize = () => {
      size.width = Math.max(1, body.offsetWidth)
      size.height = Math.max(1, body.offsetHeight)
      size.scale = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.round(size.width * size.scale))
      const h = Math.max(1, Math.round(size.height * size.scale))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }

    const frame = (now) => {
      raf = 0
      if (resizePending) {
        resizePending = false
        applyResize()
      }
      if (lost) return
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      const slow = now < slowUntil
      const stiffness = slow ? 24 : 120
      const damping = slow ? 9 : 16
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)))
      const h = dt / steps
      for (let i = 0; i < steps; i++) {
        for (const axis of [x, y]) {
          axis.v += (stiffness * (axis.target - axis.p) - damping * axis.v) * h
          axis.p += axis.v * h
        }
      }
      const tau = light.target > light.p ? 0.18 : slow ? 0.9 : 0.45
      light.p += (light.target - light.p) * (1 - Math.exp(-dt / tau))
      if (presence < 1) presence = clamp((now - presenceStart) / 600, 0, 1)

      const moving =
        Math.abs(x.target - x.p) > 0.0005 ||
        Math.abs(y.target - y.p) > 0.0005 ||
        Math.abs(x.v) > 0.0005 ||
        Math.abs(y.v) > 0.0005 ||
        Math.abs(light.target - light.p) > 0.002 ||
        presence < 1

      if (!moving) {
        x.p = x.target
        y.p = y.target
        x.v = 0
        y.v = 0
        light.p = light.target
      }
      write()

      if (renderer && size.width > 0 && size.height > 0) {
        const s = settingsRef.current
        const angle = (s.enableTilt && !reduced ? s.tiltStrength : 0) * (Math.PI / 180)
        renderer.renderPlate({
          width: size.width,
          height: size.height,
          rotateX: y.p * angle,
          rotateY: -x.p * angle,
          glare: s.glare * light.p,
          pointerX: pointer.x,
          pointerY: pointer.y,
          settings: s,
        })
      }

      if (moving && visible && pageVisible) raf = requestAnimationFrame(frame)
    }

    const wake = () => {
      if (raf || lost || !visible || !pageVisible) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    wakeRef.current = wake

    const aim = (nx, ny, on = true) => {
      x.target = clamp(nx, -1, 1)
      y.target = clamp(ny, -1, 1)
      light.target = on ? 1 : 0
      slowUntil = 0
      wake()
    }

    const aimAt = (event) => {
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1
      pointer.x = nx * size.width * 0.5
      pointer.y = ny * size.height * 0.5
      aim(nx, ny)
    }

    const release = () => aim(0, 0, false)
    const onEnter = (event) => {
      if (event.pointerType === 'mouse') aimAt(event)
    }
    const onMove = (event) => {
      if (event.pointerType === 'mouse' || event.pointerId === touchId) aimAt(event)
    }
    const onLeave = (event) => {
      if (event.pointerType === 'mouse') release()
    }
    const onDown = (event) => {
      if (event.pointerType === 'mouse') return
      touchId = event.pointerId
      aimAt(event)
    }
    const onUp = (event) => {
      if (event.pointerId !== touchId) return
      touchId = null
      release()
    }

    root.addEventListener('pointerenter', onEnter)
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', onLeave)
    root.addEventListener('pointerdown', onDown)
    root.addEventListener('pointerup', onUp)
    root.addEventListener('pointercancel', onUp)

    const onLost = (event) => {
      event.preventDefault()
      lost = true
      cancelAnimationFrame(raf)
      raf = 0
    }
    const onRestored = () => setGeneration((v) => v + 1)
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)

    const resizeObserver = new ResizeObserver(() => {
      resizePending = true
      wake()
    })
    resizeObserver.observe(body)
    applyResize()

    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
      wake()
    })
    intersection.observe(root)

    const onVisibility = () => {
      pageVisible = document.visibilityState !== 'hidden'
      wake()
    }
    document.addEventListener('visibilitychange', onVisibility)

    if (settingsRef.current.intro && !reduced && generation === 0) {
      x.p = 0.55
      y.p = -0.45
      light.p = 1
      pointer.x = 0.55 * size.width * 0.5
      pointer.y = -0.45 * size.height * 0.5
      presence = 0
      presenceStart = performance.now()
      slowUntil = performance.now() + INTRO_MS
    }
    write()
    wake()

    return () => {
      cancelAnimationFrame(raf)
      wakeRef.current = null
      resizeObserver.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      root.removeEventListener('pointerenter', onEnter)
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      root.removeEventListener('pointerdown', onDown)
      root.removeEventListener('pointerup', onUp)
      root.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      renderer?.dispose()
    }
  }, [generation])

  const corner = Math.max(0, radius)
  const cardStyle = {
    ...THEMES[palette],
    '--rc-width': toPx(width),
    '--rc-height': toPx(height),
    '--rc-radius': `${corner}px`,
  }

  return (
    <div ref={rootRef} className={`reflective-card ${className}`.trim()} style={{ ...cardStyle, ...style }}>
      <div ref={bodyRef} className="reflective-card__body">
        <canvas ref={canvasRef} className="reflective-card__canvas" aria-hidden="true" />
        <div className="reflective-card__content">{children}</div>
        <span className="reflective-card__rim" />
      </div>
    </div>
  )
}

export default memo(ReflectiveCard)
