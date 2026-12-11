/**
 * GHOST FIBERS WEBGL2 ENGINE PARA CALZADO — YANIS5D
 * Réplica fiel en WebGL 2 nativo puro (GLSL ES 3.00, sin librerías externas):
 *  - 3 cintas paramétricas 3D (instanced gl.drawArraysInstanced sin VBOs)
 *    con torsión, ondas armónicas, flujo continuo, pliegues luminosos y DoF bokeh.
 *  - Partículas de polvo ambiental en volumen 3D.
 *  - Paralaje de cámara con física de resorte amortiguado + reenfoque dinámico al cursor.
 *  - Pulso luminoso propagado al hacer clic.
 *  - Modo claro (lightMode: true) adaptado a la paleta Arena / Oro Toscano de Calzado.
 */

const VS_FULLSCREEN = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const DOT_VERTEX = `#version 300 es
precision highp float;

uniform float uTime;
uniform float uFlow;
uniform float uRoll;
uniform float uWaves;
uniform float uTwist;
uniform float uVolume;
uniform float uSpread;
uniform float uScale;
uniform float uRotation;
uniform float uPerspective;
uniform float uThreads;
uniform float uDots;
uniform float uLayerCount;
uniform float uRibbonIndex;
uniform float uThickness;
uniform float uDotLength;
uniform float uFocus;
uniform float uDof;
uniform float uBlurCap;
uniform float uIntro;
uniform vec2  uCamRot;
uniform vec2  uResolution;
uniform vec2  uMouse;
uniform float uHoverMode; // 0=focus, 1=part, 2=none
uniform float uHoverStrength;
uniform float uMouseActive;
uniform float uPulseActive;
uniform float uPulseAge;
uniform float uPulseS;
uniform float uPulseRibbon;

out vec2  vLocal;
out float vCoc;
out float vRadius;
out float vDepthNorm;
out float vAlong;
out float vAcross;
out float vFacing;
out float vSparkle;
out float vPulse;
out float vTip;
out float vIntroAlpha;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 ribbonCenter(float s, float rib, float t) {
  float x = s * 24.0;
  float ph = rib * 2.0943951;
  float y = (rib - 1.0) * 1.45 * uSpread
          + sin(s * 6.28318 * 1.15 + t * 0.55 + ph) * 1.15 * uWaves
          + sin(s * 12.56636 - t * 0.38 + ph * 1.7) * 0.36 * uWaves;
  float z = cos(s * 5.2 + t * 0.42 + ph * 1.3) * 1.35 * uWaves
          + (rib - 1.0) * 0.85;
  return vec3(x, y, z);
}

vec3 evalFiber(float s, float threadNorm, float layerNorm, float rib, float t, out float facing, out float twistAngle) {
  vec3 c0 = ribbonCenter(s, rib, t);
  vec3 c1 = ribbonCenter(s + 0.004, rib, t);
  vec3 tangent = normalize(c1 - c0);
  vec3 up = abs(tangent.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 n0 = normalize(cross(up, tangent));
  vec3 b0 = cross(tangent, n0);

  twistAngle = s * 6.28318 * uTwist + t * uRoll + rib * 1.1 + layerNorm * 0.55;
  float ct = cos(twistAngle);
  float st = sin(twistAngle);
  vec3 n = n0 * ct + b0 * st;
  vec3 b = -n0 * st + b0 * ct;

  float w = (threadNorm - 0.5) * 2.1 * uSpread;
  float v = layerNorm * 0.42 * uVolume;
  vec3 pos = c0 + n * w + b * v;

  // Rotación global de la composición
  float cr = cos(uRotation);
  float sr = sin(uRotation);
  pos.xy = mat2(cr, -sr, sr, cr) * pos.xy;
  pos *= uScale;

  // Paralaje de cámara
  float cy = cos(uCamRot.x); float sy = sin(uCamRot.x);
  float cp = cos(uCamRot.y); float sp = sin(uCamRot.y);
  pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
  pos.yz = mat2(cp, -sp, sp, cp) * pos.yz;

  vec3 viewNormal = normalize(b);
  facing = abs(viewNormal.z);
  return pos;
}

vec2 projectPos(vec3 p, float aspect) {
  float camZ = 7.5;
  float dz = max(camZ - p.z, 1.2);
  float persp = mix(1.0 / 7.5, 1.0 / dz, uPerspective);
  return vec2(p.x * persp * 2.2 / aspect, p.y * persp * 2.2);
}

void main() {
  int inst = gl_InstanceID;
  int dotsN = max(1, int(uDots));
  int threadIdx = inst / dotsN;
  int dotIdx = inst - threadIdx * dotsN;

  float threadNorm = (float(threadIdx) + 0.5) / max(uThreads, 1.0);
  float layerNorm = uLayerCount > 1.5
    ? (mod(float(threadIdx), 3.0) - 1.0)
    : 0.0;

  float jitter = hash12(vec2(float(threadIdx), float(dotIdx) + uRibbonIndex * 17.0));
  float sRaw = fract((float(dotIdx) + jitter * 0.65) / float(dotsN) + uTime * uFlow * 0.08);
  float s = sRaw - 0.5;

  float facing0, twist0;
  vec3 p0 = evalFiber(s, threadNorm, layerNorm, uRibbonIndex, uTime, facing0, twist0);

  float ds = 1.0 / float(dotsN);
  float facing1, twist1;
  vec3 p1 = evalFiber(s + ds, threadNorm, layerNorm, uRibbonIndex, uTime, facing1, twist1);

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 ndc0 = projectPos(p0, aspect);
  vec2 ndc1 = projectPos(p1, aspect);

  // Modo 'part': apartar fibras radialmente alrededor del cursor
  if (uHoverMode > 0.5 && uHoverMode < 1.5 && uMouseActive > 0.001) {
    vec2 mNdc = uMouse * 2.0 - 1.0;
    vec2 diff = (ndc0 - mNdc) * vec2(aspect, 1.0);
    float dist = length(diff);
    float push = exp(-dist * dist * 10.0) * 0.16 * uHoverStrength * uMouseActive;
    vec2 dir = dist > 1e-4 ? diff / dist : vec2(0.0, 1.0);
    ndc0 += dir * push / vec2(aspect, 1.0);
    ndc1 += dir * push / vec2(aspect, 1.0);
  }

  float camZ = 7.5;
  float depth = max(camZ - p0.z, 1.2);
  float coc = abs(depth - uFocus) * uDof * 2.6;
  coc = min(coc, uBlurCap);

  float baseRadius = (1.35 + 0.55 * (1.0 - abs(s) * 1.4)) * uThickness;
  float radius = baseRadius + coc;

  vec2 segPx = (ndc1 - ndc0) * 0.5 * uResolution;
  float segLen = length(segPx);
  vec2 dirPx = segLen > 0.001 ? segPx / segLen : vec2(1.0, 0.0);
  vec2 perpPx = vec2(-dirPx.y, dirPx.x);

  float halfLen = radius + segLen * 0.5 * uDotLength;

  // Quad de 4 vértices en TRIANGLE_STRIP: (-1,-1), (1,-1), (-1,1), (1,1)
  float vx = (gl_VertexID & 1) == 0 ? -1.0 : 1.0;
  float vy = (gl_VertexID & 2) == 0 ? -1.0 : 1.0;

  vec2 offsetPx = dirPx * (vx * halfLen) + perpPx * (vy * radius);
  vec2 finalNdc = ndc0 + offsetPx / (0.5 * uResolution);

  gl_Position = vec4(finalNdc, 0.0, 1.0);

  vLocal = vec2(vx * halfLen, vy * radius);
  vCoc = coc;
  vRadius = radius;
  vDepthNorm = clamp((depth - 4.5) / 6.0, 0.0, 1.0);
  vAlong = sRaw;
  vAcross = threadNorm;
  vFacing = facing0;
  vTip = smoothstep(0.42, 0.5, abs(s));

  // Centelleo de alta frecuencia
  float sp = sin(float(dotIdx) * 19.3 + float(threadIdx) * 7.1 + uTime * 2.8);
  vSparkle = pow(max(sp, 0.0), 36.0);

  // Pulso propagado desde el clic
  float pulse = 0.0;
  if (uPulseActive > 0.5) {
    float waveDist = abs(s - uPulseS) - uPulseAge * 0.42;
    float band = exp(-waveDist * waveDist * 85.0);
    float fade = pow(max(1.0 - uPulseAge / 1.8, 0.0), 2.0);
    float ribWeight = abs(uRibbonIndex - uPulseRibbon) < 0.2 ? 1.0 : 0.35;
    pulse = band * fade * ribWeight;
  }
  vPulse = pulse;

  // Barrido de entrada suave
  vIntroAlpha = smoothstep(0.0, 0.35, uIntro * 1.35 - sRaw * 0.35);
}
`;

const DOT_FRAGMENT = `#version 300 es
precision highp float;

in vec2  vLocal;
in float vCoc;
in float vRadius;
in float vDepthNorm;
in float vAlong;
in float vAcross;
in float vFacing;
in float vSparkle;
in float vPulse;
in float vTip;
in float vIntroAlpha;

uniform vec3  uGlowColor;
uniform vec3  uLineColor;
uniform vec3  uSecondaryColor;
uniform float uGradientMode; // 0=depth, 1=along, 2=across
uniform float uFoldGlow;
uniform float uSparkle;
uniform float uTips;
uniform float uLoad;

out vec4 fragColor;

void main() {
  float d = length(vLocal);
  float rho = d / max(vRadius, 1e-4);
  if (rho > 1.0) discard;

  float blurRatio = clamp(vCoc / max(vRadius, 1e-4), 0.0, 1.0);
  float sharp = exp(-rho * rho * 3.2);
  float bokeh = smoothstep(1.0, 0.62, rho) * (0.45 + 0.55 * smoothstep(0.2, 0.9, rho));
  float shape = mix(sharp, bokeh, blurRatio);

  // Conservación de energía al desenfocar
  float energy = 1.0 / (1.0 + vCoc * 0.22);

  float g = uGradientMode < 0.5 ? vDepthNorm : (uGradientMode < 1.5 ? vAlong : vAcross);
  vec3 baseCol = mix(uGlowColor, uSecondaryColor, g);
  float fold = pow(1.0 - vFacing, 6.0) * uFoldGlow;
  vec3 col = mix(baseCol, uLineColor, clamp(fold * 0.55 + vSparkle * uSparkle + vPulse * 0.85 + vTip * uTips * 0.6, 0.0, 1.0));

  float alpha = shape * energy * vIntroAlpha * uLoad * (0.55 + fold * 0.65 + vSparkle * uSparkle * 1.4 + vPulse * 1.8);
  fragColor = vec4(col * alpha, alpha);
}
`;

const DUST_VERTEX = `#version 300 es
precision highp float;

uniform float uTime;
uniform vec2  uCamRot;
uniform vec2  uResolution;
uniform float uFocus;
uniform float uDof;
uniform float uBlurCap;
uniform float uIntro;

out vec2  vLocal;
out float vCoc;
out float vRadius;
out float vAlpha;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

void main() {
  float id = float(gl_InstanceID);
  vec3 p = vec3(
    (hash11(id * 1.13 + 0.1) - 0.5) * 9.0,
    (hash11(id * 2.37 + 0.3) - 0.5) * 5.4,
    (hash11(id * 3.71 + 0.7) - 0.5) * 6.0
  );
  p.x += sin(uTime * 0.32 + id) * 0.35;
  p.y += cos(uTime * 0.27 + id * 1.7) * 0.28;

  float cy = cos(uCamRot.x); float sy = sin(uCamRot.x);
  float cp = cos(uCamRot.y); float sp = sin(uCamRot.y);
  p.xz = mat2(cy, -sy, sy, cy) * p.xz;
  p.yz = mat2(cp, -sp, sp, cp) * p.yz;

  float depth = max(7.5 - p.z, 1.2);
  float coc = min(abs(depth - uFocus) * uDof * 2.8, uBlurCap);
  float radius = 1.6 + hash11(id * 5.1) * 1.4 + coc;

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 ndc = vec2(p.x / depth * 2.2 / aspect, p.y / depth * 2.2);

  float vx = (gl_VertexID & 1) == 0 ? -1.0 : 1.0;
  float vy = (gl_VertexID & 2) == 0 ? -1.0 : 1.0;
  vec2 offsetPx = vec2(vx * radius, vy * radius);
  gl_Position = vec4(ndc + offsetPx / (0.5 * uResolution), 0.0, 1.0);

  vLocal = offsetPx;
  vCoc = coc;
  vRadius = radius;
  vAlpha = (0.18 + 0.25 * hash11(id * 7.9)) * uIntro;
}
`;

const DUST_FRAGMENT = `#version 300 es
precision highp float;
in vec2  vLocal;
in float vCoc;
in float vRadius;
in float vAlpha;

uniform vec3 uLineColor;
out vec4 fragColor;

void main() {
  float rho = length(vLocal) / max(vRadius, 1e-4);
  if (rho > 1.0) discard;
  float blurRatio = clamp(vCoc / max(vRadius, 1e-4), 0.0, 1.0);
  float shape = mix(exp(-rho * rho * 3.0), smoothstep(1.0, 0.55, rho) * 0.65, blurRatio);
  float a = shape * vAlpha / (1.0 + vCoc * 0.25);
  fragColor = vec4(uLineColor * a, a);
}
`;

const COMPOSITE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;

uniform sampler2D uScene;
uniform float uBrightness;
uniform float uVignette;
uniform float uGrain;
uniform float uFrame;

out vec4 fragColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec4 scene = texture(uScene, vUv);

  // Modo claro (lightMode): transforma la densidad alfa en tinta dorada/ámbar sobre Arena Toscana
  float amount = scene.a * uBrightness;
  float inkAlpha = 1.0 - exp(-amount * 1.45);
  vec3 inkCol = scene.a > 1e-4 ? scene.rgb / scene.a : vec3(0.0);

  // Viñeta sutil y grano de película
  vec2 edge = smoothstep(vec2(0.0), vec2(0.18), vUv) * smoothstep(vec2(1.0), vec2(0.82), vUv);
  float vig = mix(1.0, edge.x * edge.y, uVignette * 0.35);
  float grain = (hash12(vUv * 512.0 + mod(uFrame, 977.0)) - 0.5) * uGrain;

  float finalAlpha = clamp(inkAlpha * vig + grain * 0.15, 0.0, 1.0);
  fragColor = vec4(inkCol * finalAlpha, finalAlpha);
}
`;

// ── UTILIDADES WEBGL 2 ───────────────────────────────────────────────────────

function hexToRgb01(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, vsSrc);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    console.warn('GhostFibers VS:', gl.getShaderInfoLog(vs));
  }

  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, fsSrc);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    console.warn('GhostFibers FS:', gl.getShaderInfoLog(fs));
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  const uniforms = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i);
    if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
  }
  return { prog, uniforms };
}

function createSceneFBO(gl, w, h, useHalfFloat) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    useHalfFloat ? gl.RGBA16F : gl.RGBA8,
    w,
    h,
    0,
    gl.RGBA,
    useHalfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
    null
  );

  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, w, h };
}

// ── INICIALIZADOR PRINCIPAL ──────────────────────────────────────────────────

export function initGhostFibers(canvas) {
  const card = canvas?.parentElement;
  if (!canvas || !card) return () => {};

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return () => {};

  const useHalfFloat = !!gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('OES_texture_half_float_linear');

  const domWord = card.querySelector('.bg-word');
  if (domWord) {
    domWord.style.opacity = '1';
    delete domWord.dataset.renderedInWater;
  }

  // Paleta Esmeralda My Balance para fondo oscuro
  const CFG = {
    glowColor: hexToRgb01('#1ab178'),
    lineColor: hexToRgb01('#0eb57d'),
    secondaryColor: hexToRgb01('#a7f3d0'),
    layers: 3,
    waves: 1.0,
    twist: 1.2,
    volume: 0.7,
    spread: 1.0,
    scale: 1.0,
    rotation: (18 * Math.PI) / 180,
    perspective: 0.65,
    threads: 68,
    density: 1.0,
    thickness: 1.05,
    dotLength: 0.0, // dots
    tips: 0.0,
    foldGlow: 0.65,
    speed: 0.5,
    flow: 0.4,
    rollSpeed: 0.15,
    depthOfField: 0.85,
    particles: 0.45,
    sparkle: 0.4,
    brightness: 0.62,
    vignette: 0.3,
    grain: 0.05,
    hoverMode: 0, // 0=focus
    hoverStrength: 1.0,
    introDuration: 2.6,
  };

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const pDot       = createProgram(gl, DOT_VERTEX, DOT_FRAGMENT);
  const pDust      = createProgram(gl, DUST_VERTEX, DUST_FRAGMENT);
  const pComposite = createProgram(gl, VS_FULLSCREEN, COMPOSITE_FRAGMENT);

  let cssW = 1, cssH = 1, dpr = 1;
  let sceneFbo = null;

  function resize() {
    const rect = card.getBoundingClientRect();
    cssW = Math.max(1, Math.round(rect.width));
    cssH = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rw = Math.min(2400, Math.max(1, Math.round(cssW * dpr)));
    const rh = Math.min(2400, Math.max(1, Math.round(cssH * dpr)));
    canvas.width = rw;
    canvas.height = rh;
    if (sceneFbo) {
      gl.deleteFramebuffer(sceneFbo.fbo);
      gl.deleteTexture(sceneFbo.tex);
    }
    sceneFbo = createSceneFBO(gl, rw, rh, useHalfFloat);
  }

  resize();

  // Estado de cámara con resorte amortiguado, foco dinámico y pulso al clic
  const pointer = { x: 0.5, y: 0.5, smoothX: 0.5, smoothY: 0.5, inside: false, active: 0 };
  const cam = { yaw: 0, pitch: 0, vYaw: 0, vPitch: 0, focus: 7.5 };
  const pulse = { active: false, age: 0, s: 0, ribbon: 1 };

  let isVisible = true;
  let isPageHidden = document.hidden;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

  function toLocalUv(clientX, clientY) {
    const rect = card.getBoundingClientRect();
    if (
      clientX < rect.left || clientX > rect.right ||
      clientY < rect.top  || clientY > rect.bottom
    ) return null;
    return {
      x: (clientX - rect.left) / Math.max(rect.width, 1),
      y: 1.0 - (clientY - rect.top) / Math.max(rect.height, 1),
    };
  }

  const onPointerMove = (e) => {
    const uv = toLocalUv(e.clientX, e.clientY);
    if (!uv) {
      pointer.inside = false;
      return;
    }
    pointer.x = uv.x;
    pointer.y = uv.y;
    pointer.inside = true;
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const uv = toLocalUv(e.clientX, e.clientY);
    if (!uv) return;
    pulse.active = true;
    pulse.age = 0;
    pulse.s = (uv.x - 0.5) * 0.9;
    pulse.ribbon = uv.y < 0.36 ? 0 : uv.y > 0.64 ? 2 : 1;
  };

  const onResize = () => resize();
  const onVisChange = () => { isPageHidden = document.hidden; };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisChange);

  const ro = new ResizeObserver(() => resize());
  ro.observe(card);

  const io = new IntersectionObserver((entries) => {
    isVisible = entries[0]?.isIntersecting ?? true;
  }, { threshold: 0.01 });
  io.observe(card);

  let raf = 0;
  let frame = 0;
  const startTime = performance.now();
  let lastTime = startTime;

  const dotsPerFiber = Math.round(240 * CFG.density);
  const totalInstances = CFG.threads * dotsPerFiber;
  const blurCap = 22 * Math.min(1, Math.max(0.45, Math.sqrt(56000 / (totalInstances * CFG.layers))));
  const load = Math.min(1, Math.sqrt(45000 / (totalInstances * CFG.layers)));

  function render(now) {
    raf = requestAnimationFrame(render);
    if (!isVisible || isPageHidden) {
      lastTime = now;
      return;
    }

    const dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    const elapsed = (now - startTime) * 0.001;
    const simTime = reducedMotion ? 0 : elapsed * CFG.speed;
    const intro = Math.min(1, elapsed / CFG.introDuration);

    // Suavizado de presencia del puntero
    const targetActive = pointer.inside ? 1 : 0;
    pointer.active += (targetActive - pointer.active) * (1 - Math.exp(-dt / (pointer.inside ? 0.08 : 0.6)));
    pointer.smoothX += (pointer.x - pointer.smoothX) * (1 - Math.exp(-dt / 0.08));
    pointer.smoothY += (pointer.y - pointer.smoothY) * (1 - Math.exp(-dt / 0.08));

    // Física de resorte amortiguado para paralaje (k = 30, damping = 11)
    const targetYaw = (pointer.smoothX - 0.5) * 0.22 * pointer.active * CFG.hoverStrength;
    const targetPitch = (pointer.smoothY - 0.5) * 0.14 * pointer.active * CFG.hoverStrength;
    const ay = 30 * (targetYaw - cam.yaw) - 11 * cam.vYaw;
    const ap = 30 * (targetPitch - cam.pitch) - 11 * cam.vPitch;
    cam.vYaw += ay * dt;
    cam.vPitch += ap * dt;
    cam.yaw += cam.vYaw * dt;
    cam.pitch += cam.vPitch * dt;

    // Reenfoque dinámico según profundidad aproximada de la cinta bajo el cursor
    const targetFocus = pointer.inside
      ? 7.5 + (pointer.smoothY - 0.5) * 2.2
      : 7.5;
    cam.focus += (targetFocus - cam.focus) * (1 - Math.exp(-dt / 0.35));

    if (pulse.active) {
      pulse.age += dt;
      if (pulse.age >= 1.8) pulse.active = false;
    }

    // ── ETAPA 1: Escena en FBO con blending aditivo (gl.ONE, gl.ONE) ────────
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
    gl.viewport(0, 0, sceneFbo.w, sceneFbo.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(pDot.prog);
    gl.uniform1f(pDot.uniforms.uTime, simTime);
    gl.uniform1f(pDot.uniforms.uFlow, CFG.flow);
    gl.uniform1f(pDot.uniforms.uRoll, CFG.rollSpeed);
    gl.uniform1f(pDot.uniforms.uWaves, CFG.waves);
    gl.uniform1f(pDot.uniforms.uTwist, CFG.twist);
    gl.uniform1f(pDot.uniforms.uVolume, CFG.volume);
    gl.uniform1f(pDot.uniforms.uSpread, CFG.spread);
    gl.uniform1f(pDot.uniforms.uScale, CFG.scale);
    gl.uniform1f(pDot.uniforms.uRotation, CFG.rotation);
    gl.uniform1f(pDot.uniforms.uPerspective, CFG.perspective);
    gl.uniform1f(pDot.uniforms.uThreads, CFG.threads);
    gl.uniform1f(pDot.uniforms.uDots, dotsPerFiber);
    gl.uniform1f(pDot.uniforms.uLayerCount, CFG.layers);
    gl.uniform1f(pDot.uniforms.uThickness, CFG.thickness);
    gl.uniform1f(pDot.uniforms.uDotLength, CFG.dotLength);
    gl.uniform1f(pDot.uniforms.uFocus, cam.focus);
    gl.uniform1f(pDot.uniforms.uDof, CFG.depthOfField);
    gl.uniform1f(pDot.uniforms.uBlurCap, blurCap);
    gl.uniform1f(pDot.uniforms.uIntro, intro);
    gl.uniform2f(pDot.uniforms.uCamRot, cam.yaw, cam.pitch);
    gl.uniform2f(pDot.uniforms.uResolution, sceneFbo.w, sceneFbo.h);
    gl.uniform2f(pDot.uniforms.uMouse, pointer.smoothX, pointer.smoothY);
    gl.uniform1f(pDot.uniforms.uHoverMode, CFG.hoverMode);
    gl.uniform1f(pDot.uniforms.uHoverStrength, CFG.hoverStrength);
    gl.uniform1f(pDot.uniforms.uMouseActive, pointer.active);
    gl.uniform1f(pDot.uniforms.uPulseActive, pulse.active ? 1 : 0);
    gl.uniform1f(pDot.uniforms.uPulseAge, pulse.age);
    gl.uniform1f(pDot.uniforms.uPulseS, pulse.s);
    gl.uniform1f(pDot.uniforms.uPulseRibbon, pulse.ribbon);

    gl.uniform3fv(pDot.uniforms.uGlowColor, CFG.glowColor);
    gl.uniform3fv(pDot.uniforms.uLineColor, CFG.lineColor);
    gl.uniform3fv(pDot.uniforms.uSecondaryColor, CFG.secondaryColor);
    gl.uniform1f(pDot.uniforms.uGradientMode, 0);
    gl.uniform1f(pDot.uniforms.uFoldGlow, CFG.foldGlow);
    gl.uniform1f(pDot.uniforms.uSparkle, CFG.sparkle);
    gl.uniform1f(pDot.uniforms.uTips, CFG.tips);
    gl.uniform1f(pDot.uniforms.uLoad, load);

    for (let rib = 0; rib < CFG.layers; rib++) {
      gl.uniform1f(pDot.uniforms.uRibbonIndex, rib);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, totalInstances);
    }

    // Polvo ambiental 3D
    if (CFG.particles > 0.01) {
      gl.useProgram(pDust.prog);
      gl.uniform1f(pDust.uniforms.uTime, simTime);
      gl.uniform2f(pDust.uniforms.uCamRot, cam.yaw, cam.pitch);
      gl.uniform2f(pDust.uniforms.uResolution, sceneFbo.w, sceneFbo.h);
      gl.uniform1f(pDust.uniforms.uFocus, cam.focus);
      gl.uniform1f(pDust.uniforms.uDof, CFG.depthOfField);
      gl.uniform1f(pDust.uniforms.uBlurCap, blurCap);
      gl.uniform1f(pDust.uniforms.uIntro, intro);
      gl.uniform3fv(pDust.uniforms.uLineColor, CFG.lineColor);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(420 * CFG.particles));
    }

    // ── ETAPA 2: Composición final en modo claro sobre #F9F3EA ──────────────
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);

    gl.useProgram(pComposite.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
    gl.uniform1i(pComposite.uniforms.uScene, 0);
    gl.uniform1f(pComposite.uniforms.uBrightness, CFG.brightness);
    gl.uniform1f(pComposite.uniforms.uVignette, CFG.vignette);
    gl.uniform1f(pComposite.uniforms.uGrain, CFG.grain);
    gl.uniform1f(pComposite.uniforms.uFrame, frame++);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  raf = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisChange);
    ro.disconnect();
    io.disconnect();
    if (sceneFbo) {
      gl.deleteFramebuffer(sceneFbo.fbo);
      gl.deleteTexture(sceneFbo.tex);
    }
    gl.deleteVertexArray(vao);
  };
}
